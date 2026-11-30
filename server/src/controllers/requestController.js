const prisma = require('../utils/prismaClient');
const { generateTrackingId } = require('../utils/trackingId');
const { calculatePriorityScore } = require('../services/priorityScorer');
const { validateStatusTransition } = require('../services/stateMachine');
const { haversineDistance } = require('../services/haversine');
const { storageAdapter } = require('../adapters/storageAdapter');
const { speechToTextAdapter } = require('../adapters/speechToTextAdapter');
const { broadcastEvent } = require('../utils/socket');
const { logAudit } = require('../middleware/audit');

/**
 * Create or sync an emergency SOS request (Idempotent via UUID)
 */
async function createRequest(req, res) {
  try {
    const {
      uuid,
      lat,
      lng,
      address = '',
      needs = [],
      peopleCount = 1,
      elderlyCount = 0,
      childrenCount = 0,
      pregnantCount = 0,
      disabledCount = 0,
      phone,
      contactName,
      medicalNotes = '',
      audioUrl = null,
      transcript = null,
      source = 'APP',
      originalCreatedAt
    } = req.body;

    if (!uuid) {
      return res.status(400).json({ error: 'Client-generated UUID is required for idempotency' });
    }

    if (lat === undefined || lng === undefined) {
      return res.status(400).json({ error: 'GPS coordinates (lat, lng) are required' });
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);

    // 1. Idempotency Check
    const existingRequest = await prisma.request.findUnique({
      where: { uuid },
      include: {
        zone: true,
        assignments: true,
        statusHistories: true
      }
    });

    if (existingRequest) {
      return res.status(200).json({
        message: 'Request already received (idempotent response)',
        request: existingRequest
      });
    }

    // 2. Attach Household if user is logged in
    let householdId = null;
    let finalPhone = phone || (req.user ? req.user.phone : null);
    let finalContactName = contactName || (req.user ? req.user.name : 'Citizen in Distress');
    let finalMedical = medicalNotes;
    let finalPeople = parseInt(peopleCount, 10) || 1;
    let finalElderly = parseInt(elderlyCount, 10) || 0;
    let finalChildren = parseInt(childrenCount, 10) || 0;
    let finalPregnant = parseInt(pregnantCount, 10) || 0;
    let finalDisabled = parseInt(disabledCount, 10) || 0;

    if (req.user) {
      const household = await prisma.household.findUnique({
        where: { userId: req.user.id }
      });
      if (household) {
        householdId = household.id;
        if (!phone) finalPhone = household.phone;
        if (!contactName) finalContactName = household.headName;
        if (!medicalNotes) finalMedical = household.medicalNotes || '';
        // If counts weren't provided explicitly in SOS, take from household
        if (peopleCount === undefined || peopleCount === 1) finalPeople = household.totalMembers;
        if (elderlyCount === undefined || elderlyCount === 0) finalElderly = household.elderlyCount;
        if (childrenCount === undefined || childrenCount === 0) finalChildren = household.childrenCount;
        if (pregnantCount === undefined || pregnantCount === 0) finalPregnant = household.pregnantCount;
        if (disabledCount === undefined || disabledCount === 0) finalDisabled = household.disabledCount;
      }
    }

    // 3. Find matching flood zone in Chennai
    const zones = await prisma.floodZone.findMany();
    let matchedZone = null;
    let inHighRiskZone = false;

    for (const zone of zones) {
      const dist = haversineDistance(latitude, longitude, zone.centerLat, zone.centerLng);
      if (dist <= zone.radiusKm) {
        matchedZone = zone;
        if (zone.riskLevel === 'HIGH') {
          inHighRiskZone = true;
        }
        break;
      }
    }

    // 4. Calculate Priority Score
    const priorityScore = calculatePriorityScore({
      needs,
      peopleCount: finalPeople,
      elderlyCount: finalElderly,
      childrenCount: finalChildren,
      pregnantCount: finalPregnant,
      disabledCount: finalDisabled,
      createdAt: originalCreatedAt ? new Date(originalCreatedAt) : new Date(),
      inHighRiskZone
    });

    // 5. Generate tracking ID
    const trackingId = generateTrackingId('CHN');

    const needsArray = Array.isArray(needs) ? needs : (typeof needs === 'string' ? JSON.parse(needs || '[]') : []);

    const created = await prisma.request.create({
      data: {
        uuid,
        trackingId,
        lat: latitude,
        lng: longitude,
        address: address || (matchedZone ? `${matchedZone.name} Area` : 'Chennai Metropolitan Area'),
        needs: JSON.stringify(needsArray),
        peopleCount: finalPeople,
        elderlyCount: finalElderly,
        childrenCount: finalChildren,
        pregnantCount: finalPregnant,
        disabledCount: finalDisabled,
        status: 'REPORTED',
        priorityScore,
        source,
        audioUrl,
        transcript,
        phone: finalPhone,
        contactName: finalContactName,
        medicalNotes: finalMedical,
        userId: req.user ? req.user.id : null,
        householdId,
        zoneId: matchedZone ? matchedZone.id : null,
        originalCreatedAt: originalCreatedAt ? new Date(originalCreatedAt) : new Date(),
        syncedAt: new Date(),
        statusHistories: {
          create: {
            fromStatus: 'NONE',
            toStatus: 'REPORTED',
            changedByUserId: req.user ? req.user.id : null,
            changedByName: req.user ? req.user.name : (finalContactName || 'Citizen SOS'),
            reason: 'Emergency SOS reported by citizen'
          }
        }
      },
      include: {
        zone: true,
        assignments: true,
        statusHistories: true
      }
    });

    // Real-time broadcast
    broadcastEvent('new_request', created);

    return res.status(201).json({
      message: 'Emergency request registered successfully',
      trackingId: created.trackingId,
      request: created
    });
  } catch (error) {
    console.error('[Create Request Error]', error);
    return res.status(500).json({ error: 'Failed to create emergency request: ' + error.message });
  }
}

/**
 * Handle audio upload & trigger speech-to-text adapter
 */
async function uploadAudio(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Audio file is required' });
    }

    const { language = 'en' } = req.body;
    
    // Save to storage adapter
    const saved = await storageAdapter.saveFile({
      buffer: req.file.buffer,
      filename: req.file.originalname || `voice_note_${Date.now()}.webm`,
      mimetype: req.file.mimetype || 'audio/webm'
    });

    // Mock speech-to-text transcription
    const sttResult = await speechToTextAdapter.transcribe({
      buffer: req.file.buffer,
      mimetype: req.file.mimetype,
      languageHint: language
    });

    return res.json({
      audioUrl: saved.url,
      transcript: sttResult.transcript,
      confidence: sttResult.confidence,
      language: sttResult.language
    });
  } catch (error) {
    console.error('[Upload Audio Error]', error);
    return res.status(500).json({ error: 'Audio upload/transcription failed' });
  }
}

/**
 * Get request by public Tracking ID (with live ETA and timeline)
 */
async function getByTrackingId(req, res) {
  try {
    const { trackingId } = req.params;

    const request = await prisma.request.findUnique({
      where: { trackingId: trackingId.toUpperCase() },
      include: {
        zone: true,
        assignments: {
          include: {
            resource: true,
            volunteer: {
              select: { id: true, name: true, phone: true, currentLat: true, currentLng: true }
            }
          }
        },
        statusHistories: {
          orderBy: { timestamp: 'asc' }
        }
      }
    });

    if (!request) {
      return res.status(404).json({ error: 'Emergency request not found for tracking ID ' + trackingId });
    }

    // Mask sensitive details for public citizen tracking if not owner
    const isOwner = req.user && req.user.id === request.userId;
    const isPrivileged = req.user && (req.user.role === 'COORDINATOR' || req.user.role === 'ADMIN');

    const safeResponse = {
      ...request,
      needs: JSON.parse(request.needs || '[]'),
      phone: (isOwner || isPrivileged) ? request.phone : (request.phone ? request.phone.replace(/(\d{3})\d{4}(\d{3})/, '$1****$2') : null),
      medicalNotes: (isOwner || isPrivileged) ? request.medicalNotes : undefined
    };

    return res.json({ request: safeResponse });
  } catch (error) {
    console.error('[Get By Tracking ID Error]', error);
    return res.status(500).json({ error: 'Failed to retrieve tracking details' });
  }
}

/**
 * Citizen cancel / update: "I'm safe"
 */
async function markSafe(req, res) {
  try {
    const { trackingId } = req.params;
    const { reason = "Citizen reported safe" } = req.body;

    const request = await prisma.request.findUnique({
      where: { trackingId: trackingId.toUpperCase() }
    });

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const updated = await prisma.request.update({
      where: { id: request.id },
      data: {
        status: 'RESOLVED',
        statusHistories: {
          create: {
            fromStatus: request.status,
            toStatus: 'RESOLVED',
            changedByUserId: req.user ? req.user.id : null,
            changedByName: req.user ? req.user.name : (request.contactName || 'Citizen'),
            reason: reason || 'Citizen marked as safe'
          }
        }
      },
      include: {
        statusHistories: true
      }
    });

    broadcastEvent('request_updated', updated);

    return res.json({
      message: 'Request updated: you are marked as safe. Relief teams notified.',
      request: updated
    });
  } catch (error) {
    console.error('[Mark Safe Error]', error);
    return res.status(500).json({ error: 'Failed to update status' });
  }
}

/**
 * List requests with filters (for coordinator dashboard & map)
 */
async function listRequests(req, res) {
  try {
    const { status, zoneId, need, minPriority } = req.query;

    const where = {
      status: status ? String(status).toUpperCase() : undefined,
      zoneId: zoneId || undefined,
      priorityScore: minPriority ? { gte: parseFloat(minPriority) } : undefined
    };

    const requests = await prisma.request.findMany({
      where,
      orderBy: { priorityScore: 'desc' },
      include: {
        zone: true,
        assignments: {
          include: {
            resource: true,
            volunteer: {
              select: { id: true, name: true, phone: true }
            }
          }
        },
        statusHistories: {
          orderBy: { timestamp: 'asc' }
        }
      }
    });

    // Check privileges for PII
    const isPrivileged = req.user && (req.user.role === 'COORDINATOR' || req.user.role === 'ADMIN');

    if (isPrivileged) {
      // Log privacy audit for bulk request view
      logAudit({
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        action: 'PHONE_ACCESSED',
        entityType: 'REQUEST_LIST',
        details: `Coordinator viewed list of ${requests.length} requests with contact details`,
        ipAddress: req.ip
      });
    }

    const sanitized = requests.map(r => ({
      ...r,
      needs: JSON.parse(r.needs || '[]'),
      phone: isPrivileged ? r.phone : (r.phone ? r.phone.replace(/(\d{3})\d{4}(\d{3})/, '$1****$2') : null),
      medicalNotes: isPrivileged ? r.medicalNotes : undefined
    }));

    return res.json({ requests: sanitized });
  } catch (error) {
    console.error('[List Requests Error]', error);
    return res.status(500).json({ error: 'Failed to list requests' });
  }
}

/**
 * Get single request by ID with full relations and privacy audit
 */
async function getRequestById(req, res) {

  try {
    const { id } = req.params;

    const request = await prisma.request.findUnique({
      where: { id },
      include: {
        zone: true,
        assignments: {
          include: {
            resource: true,
            volunteer: {
              select: { id: true, name: true, phone: true }
            }
          }
        },
        statusHistories: {
          orderBy: { timestamp: 'desc' }
        }
      }
    });

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const isPrivileged = req.user && (req.user.role === 'COORDINATOR' || req.user.role === 'ADMIN');

    if (isPrivileged) {
      await logAudit({
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        action: 'PHONE_ACCESSED',
        entityType: 'REQUEST',
        entityId: request.id,
        details: `Coordinator viewed full details and contact number for tracking ID ${request.trackingId}`,
        ipAddress: req.ip
      });
    }

    const sanitized = {
      ...request,
      needs: JSON.parse(request.needs || '[]'),
      phone: isPrivileged ? request.phone : (request.phone ? request.phone.replace(/(\d{3})\d{4}(\d{3})/, '$1****$2') : null),
      medicalNotes: isPrivileged ? request.medicalNotes : undefined
    };

    return res.json({ request: sanitized });
  } catch (error) {
    console.error('[Get Request By ID Error]', error);
    return res.status(500).json({ error: 'Failed to retrieve request details' });
  }
}

/**
 * Transition request status enforcing state machine and logging append-only audit
 */
async function transitionStatus(req, res) {
  try {
    const { id } = req.params;
    const { toStatus, reason } = req.body;

    if (!toStatus) {
      return res.status(400).json({ error: 'Target status (toStatus) is required' });
    }

    const request = await prisma.request.findUnique({
      where: { id }
    });

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const targetStatus = String(toStatus).toUpperCase();
    const currentStatus = String(request.status).toUpperCase();

    // Enforce strict State Machine validation
    const validation = validateStatusTransition(currentStatus, targetStatus);
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.error,
        currentStatus,
        attemptedStatus: targetStatus
      });
    }

    const changedByUserId = req.user ? req.user.id : null;
    const changedByName = req.user ? `${req.user.name} (${req.user.role})` : 'Coordinator Operations';
    const transitionReason = reason || `Status updated from ${currentStatus} to ${targetStatus}`;

    // Update request and append to StatusHistory
    const updated = await prisma.request.update({
      where: { id },
      data: {
        status: targetStatus,
        statusHistories: {
          create: {
            fromStatus: currentStatus,
            toStatus: targetStatus,
            changedByUserId,
            changedByName,
            reason: transitionReason
          }
        }
      },
      include: {
        zone: true,
        assignments: {
          include: { resource: true, volunteer: true }
        },
        statusHistories: {
          orderBy: { timestamp: 'desc' }
        }
      }
    });

    // Write immutable AuditLog
    await logAudit({
      userId: changedByUserId,
      userName: req.user ? req.user.name : 'Coordinator',
      userRole: req.user ? req.user.role : 'COORDINATOR',
      action: targetStatus === 'VERIFIED' ? 'VERIFY_REQUEST' : (targetStatus === 'REJECTED' ? 'REJECT_REQUEST' : 'STATUS_CHANGE'),
      entityType: 'REQUEST',
      entityId: request.id,
      details: `Status transitioned from ${currentStatus} to ${targetStatus}. Reason: ${transitionReason}`,
      ipAddress: req.ip
    });

    // Broadcast real-time update
    broadcastEvent('request_updated', {
      ...updated,
      needs: JSON.parse(updated.needs || '[]')
    });

    return res.json({
      message: `Request status transitioned to ${targetStatus} successfully`,
      request: {
        ...updated,
        needs: JSON.parse(updated.needs || '[]')
      }
    });
  } catch (error) {
    console.error('[Transition Status Error]', error);
    return res.status(500).json({ error: 'Failed to transition status: ' + error.message });
  }
}

/**
 * Log audio played event for privacy compliance
 */
async function logAudioPlayed(req, res) {
  try {
    const { id } = req.params;
    const request = await prisma.request.findUnique({ where: { id } });

    if (request && req.user) {
      await logAudit({
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        action: 'AUDIO_ACCESSED',
        entityType: 'REQUEST',
        entityId: request.id,
        details: `Played emergency voice recording for tracking ID ${request.trackingId}`,
        ipAddress: req.ip
      });
    }

    return res.json({ message: 'Audio access logged' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to log audio access' });
  }
}

module.exports = {
  createRequest,
  uploadAudio,
  getByTrackingId,
  markSafe,
  listRequests,
  getRequestById,
  transitionStatus,
  logAudioPlayed
};

