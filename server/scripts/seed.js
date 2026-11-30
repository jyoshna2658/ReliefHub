const bcrypt = require('bcryptjs');
const prisma = require('../src/utils/prismaClient');
const { generateTrackingId } = require('../src/utils/trackingId');
const { calculatePriorityScore } = require('../src/services/priorityScorer');

async function seed() {
  console.log('[Seed] Starting ReliefHub database seed...');

  // Clean existing data
  await prisma.auditLog.deleteMany();
  await prisma.statusHistory.deleteMany();
  await prisma.assignment.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.request.deleteMany();
  await prisma.alert.deleteMany();
  await prisma.resource.deleteMany();
  await prisma.household.deleteMany();
  await prisma.floodZone.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('relief123', 10);

  // 1. Seed Users (Roles: CITIZEN, VOLUNTEER, COORDINATOR, ADMIN)
  console.log('[Seed] Seeding Users with all 4 roles...');
  const citizenUser = await prisma.user.create({
    data: {
      name: 'Ravi Kumar (Citizen)',
      email: 'citizen@reliefhub.org',
      phone: '+919840111111',
      password: passwordHash,
      role: 'CITIZEN'
    }
  });

  const volunteer1 = await prisma.user.create({
    data: {
      name: 'Karthik Raja (Field Volunteer)',
      email: 'volunteer@reliefhub.org',
      phone: '+919840222222',
      password: passwordHash,
      role: 'VOLUNTEER',
      organization: 'Chennai Red Cross Relief Team',
      currentLat: 12.9800,
      currentLng: 80.2250,
      lastLocationUpdate: new Date()
    }
  });

  const volunteer2 = await prisma.user.create({
    data: {
      name: 'Senthil Nathan (Boat Rescue Volunteer)',
      email: 'volunteer2@reliefhub.org',
      phone: '+919840222223',
      password: passwordHash,
      role: 'VOLUNTEER',
      organization: 'Tamil Nadu Fishermen Disaster Squad',
      currentLat: 12.9720,
      currentLng: 80.2180,
      lastLocationUpdate: new Date()
    }
  });

  const volunteer3 = await prisma.user.create({
    data: {
      name: 'Ananya Sharma (Medical Volunteer)',
      email: 'volunteer3@reliefhub.org',
      phone: '+919840222224',
      password: passwordHash,
      role: 'VOLUNTEER',
      organization: 'Doctors For Disaster Response',
      currentLat: 12.9280,
      currentLng: 80.1050,
      lastLocationUpdate: new Date()
    }
  });

  const volunteer4 = await prisma.user.create({
    data: {
      name: 'Priya Mani (Logistics Volunteer)',
      email: 'volunteer4@reliefhub.org',
      phone: '+919840222225',
      password: passwordHash,
      role: 'VOLUNTEER',
      organization: 'ReliefHub Rapid Volunteers',
      currentLat: 13.0050,
      currentLng: 80.2520,
      lastLocationUpdate: new Date()
    }
  });

  const volunteer5 = await prisma.user.create({
    data: {
      name: 'Deepak V (Rescue Driver)',
      email: 'volunteer5@reliefhub.org',
      phone: '+919840222226',
      password: passwordHash,
      role: 'VOLUNTEER',
      organization: '4x4 Chennai Offroad Rescue',
      currentLat: 12.9310,
      currentLng: 80.1120,
      lastLocationUpdate: new Date()
    }
  });

  const coordinatorUser = await prisma.user.create({
    data: {
      name: 'Dr. Meena Swaminathan (Zonal Coordinator)',
      email: 'coordinator@reliefhub.org',
      phone: '+919840333333',
      password: passwordHash,
      role: 'COORDINATOR',
      organization: 'Tamil Nadu State Disaster Management Authority'
    }
  });

  const adminUser = await prisma.user.create({
    data: {
      name: 'Chief Admin (ReliefHub Operations)',
      email: 'admin@reliefhub.org',
      phone: '+919840444444',
      password: passwordHash,
      role: 'ADMIN',
      organization: 'SDG Emergency Command Center'
    }
  });

  // 2. Seed Citizen Household Profile
  console.log('[Seed] Seeding Household Profile for Citizen...');
  await prisma.household.create({
    data: {
      userId: citizenUser.id,
      headName: 'Ravi Kumar',
      phone: '+919840111111',
      address: 'Plot 42, 3rd Main Road, Ram Nagar, Velachery, Chennai',
      lat: 12.9780,
      lng: 80.2230,
      totalMembers: 4,
      elderlyCount: 1,
      childrenCount: 1,
      pregnantCount: 0,
      disabledCount: 0,
      medicalNotes: 'Elderly grandfather requires blood pressure medication and dry shelter'
    }
  });

  // 3. Seed Flood Zones (Velachery, Tambaram, Adyar)
  console.log('[Seed] Seeding 3 Chennai Flood-Risk Zones...');
  const zoneVelachery = await prisma.floodZone.create({
    data: {
      name: 'Velachery',
      riskLevel: 'HIGH',
      centerLat: 12.9759,
      centerLng: 80.2212,
      radiusKm: 3.5,
      description: 'Severe waterlogging around lake basin and MRTS line. Rapid inundation risk.'
    }
  });

  const zoneTambaram = await prisma.floodZone.create({
    data: {
      name: 'Tambaram',
      riskLevel: 'HIGH',
      centerLat: 12.9249,
      centerLng: 80.1000,
      radiusKm: 4.0,
      description: 'Adyar upstream runoff, low-lying colonies submerged.'
    }
  });

  const zoneAdyar = await prisma.floodZone.create({
    data: {
      name: 'Adyar',
      riskLevel: 'MEDIUM',
      centerLat: 13.0012,
      centerLng: 80.2565,
      radiusKm: 3.0,
      description: 'River mouth area, storm surge and estuary backwater monitoring.'
    }
  });

  // 4. Seed Resources & Inventory (10 resources)
  console.log('[Seed] Seeding 10 Emergency Resources with Inventory...');
  const resourcesData = [
    {
      name: 'Velachery Inflatable Rescue Boat 1',
      type: 'BOAT',
      ownerOrg: 'TNSDMA Water Rescue Unit',
      contactPhone: '+919840500001',
      lat: 12.9740,
      lng: 80.2190,
      capacity: 8,
      quantity: 8,
      status: 'AVAILABLE'
    },
    {
      name: 'Velachery Inflatable Rescue Boat 2',
      type: 'BOAT',
      ownerOrg: 'National Disaster Response Force (NDRF)',
      contactPhone: '+919840500002',
      lat: 12.9790,
      lng: 80.2240,
      capacity: 10,
      quantity: 10,
      status: 'AVAILABLE'
    },
    {
      name: 'Tambaram 4x4 High-Clearance Ambulance',
      type: 'AMBULANCE',
      ownerOrg: '108 GVK Emergency Services',
      contactPhone: '+919840500003',
      lat: 12.9260,
      lng: 80.0980,
      capacity: 4,
      quantity: 4,
      status: 'AVAILABLE'
    },
    {
      name: 'Adyar Emergency Medical Mobile Van',
      type: 'AMBULANCE',
      ownerOrg: 'Fortis Malar Disaster Support',
      contactPhone: '+919840500004',
      lat: 13.0030,
      lng: 80.2540,
      capacity: 3,
      quantity: 3,
      status: 'AVAILABLE'
    },
    {
      name: 'Velachery Community Center Shelter',
      type: 'SHELTER',
      ownerOrg: 'Greater Chennai Corporation (GCC)',
      contactPhone: '+919840500005',
      lat: 12.9810,
      lng: 80.2270,
      capacity: 150,
      quantity: 95, // 95 free beds
      status: 'AVAILABLE'
    },
    {
      name: 'Tambaram Govt Higher Secondary Shelter',
      type: 'SHELTER',
      ownerOrg: 'Chengalpattu District Admin',
      contactPhone: '+919840500006',
      lat: 12.9220,
      lng: 80.1030,
      capacity: 200,
      quantity: 140, // 140 free beds
      status: 'AVAILABLE'
    },
    {
      name: 'Adyar Youth Hostel Relief Camp',
      type: 'SHELTER',
      ownerOrg: 'Tamil Nadu Youth Welfare',
      contactPhone: '+919840500007',
      lat: 13.0060,
      lng: 80.2590,
      capacity: 100,
      quantity: 65,
      status: 'AVAILABLE'
    },
    {
      name: 'Velachery Food & Water Distribution Hub',
      type: 'FOOD_STOCK',
      ownerOrg: 'Akshaya Patra Foundation',
      contactPhone: '+919840500008',
      lat: 12.9730,
      lng: 80.2150,
      capacity: 2000,
      quantity: 1200,
      status: 'AVAILABLE'
    },
    {
      name: 'Tambaram Dry Rations & Water Point',
      type: 'FOOD_STOCK',
      ownerOrg: 'Bhoomika Trust',
      contactPhone: '+919840500009',
      lat: 12.9290,
      lng: 80.1080,
      capacity: 1500,
      quantity: 850,
      status: 'AVAILABLE'
    },
    {
      name: 'Chennai Central Rapid Medical Camp',
      type: 'VOLUNTEER_TEAM',
      ownerOrg: 'Red Cross Disaster First Aid Unit',
      contactPhone: '+919840500010',
      lat: 12.9900,
      lng: 80.2350,
      capacity: 20,
      quantity: 18,
      status: 'AVAILABLE'
    }
  ];

  for (const r of resourcesData) {
    const resObj = await prisma.resource.create({ data: r });
    // Add inventory
    if (r.type === 'FOOD_STOCK') {
      await prisma.inventory.create({
        data: {
          resourceId: resObj.id,
          itemName: 'Cooked Meal & Water Packets',
          unit: 'packets',
          totalQuantity: r.capacity,
          availableQuantity: r.quantity,
          lowStockThreshold: 200
        }
      });
    } else if (r.type === 'SHELTER') {
      await prisma.inventory.create({
        data: {
          resourceId: resObj.id,
          itemName: 'Emergency Dry Beds',
          unit: 'beds',
          totalQuantity: r.capacity,
          availableQuantity: r.quantity,
          lowStockThreshold: 25
        }
      });
    }
  }

  // 5. Seed Emergency Alerts
  console.log('[Seed] Seeding Alerts...');
  await prisma.alert.createMany({
    data: [
      {
        title: 'Velachery Red Alert - Rapid Lake Spillover',
        message: 'Velachery main lake level reached full crest. Residents on ground floors advised to evacuate to Velachery Community Shelter immediately.',
        zoneId: zoneVelachery.id,
        severity: 'CRITICAL',
        sentVia: 'APP_AND_SMS'
      },
      {
        title: 'Tambaram Flash Inundation Advisory',
        message: 'Adyar surplus weir opened. Water levels in Mudichur & Tambaram low areas rising 1 ft/hr. Rescue teams deployed.',
        zoneId: zoneTambaram.id,
        severity: 'CRITICAL',
        sentVia: 'APP_AND_SMS'
      },
      {
        title: 'Safe Drinking Water Distribution Notice',
        message: 'Mobile clean water tankers stationed at Adyar and Velachery bus depots. Boiling drinking water strictly advised.',
        zoneId: zoneAdyar.id,
        severity: 'INFO',
        sentVia: 'APP_ONLY'
      }
    ]
  });

  // 6. Seed 40 Requests (Simulated flood in Chennai, covering App, SMS, Social, with duplicate pairs)
  console.log('[Seed] Seeding 40 simulated emergency requests...');

  const mockLocations = [
    // Velachery (Zone 1)
    { lat: 12.9765, lng: 80.2220, address: 'Bhuvaneshwari Nagar, Velachery', zone: zoneVelachery },
    { lat: 12.9782, lng: 80.2241, address: 'Ram Nagar 2nd Street, Velachery', zone: zoneVelachery },
    { lat: 12.9745, lng: 80.2185, address: 'Near Velachery MRTS Station', zone: zoneVelachery },
    { lat: 12.9790, lng: 80.2260, address: 'Dhandeeswaram Nagar, Velachery', zone: zoneVelachery },
    { lat: 12.9725, lng: 80.2160, address: 'TNHB Colony, Velachery', zone: zoneVelachery },
    { lat: 12.9815, lng: 80.2280, address: 'Baby Nagar, Velachery', zone: zoneVelachery },
    { lat: 12.9770, lng: 80.2205, address: 'Vijaya Nagar Bus Stand, Velachery', zone: zoneVelachery },
    
    // Tambaram (Zone 2)
    { lat: 12.9255, lng: 80.1020, address: 'Mudichur Road, Tambaram West', zone: zoneTambaram },
    { lat: 12.9280, lng: 80.0960, address: 'Krishna Nagar, Tambaram', zone: zoneTambaram },
    { lat: 12.9210, lng: 80.1050, address: 'Old Tambaram Market Area', zone: zoneTambaram },
    { lat: 12.9300, lng: 80.1100, address: 'East Tambaram Railway Border', zone: zoneTambaram },
    { lat: 12.9180, lng: 80.0920, address: 'Varadarajapuram, Tambaram', zone: zoneTambaram },
    { lat: 12.9265, lng: 80.1040, address: 'Gandhi Nagar, Tambaram', zone: zoneTambaram },
    
    // Adyar (Zone 3)
    { lat: 13.0020, lng: 80.2580, address: 'Canal Bank Road, Adyar', zone: zoneAdyar },
    { lat: 13.0045, lng: 80.2540, address: 'Gandhi Nagar, Adyar', zone: zoneAdyar },
    { lat: 12.9985, lng: 80.2590, address: 'Besant Nagar Avenue, Adyar', zone: zoneAdyar },
    { lat: 13.0070, lng: 80.2510, address: 'Kasturba Nagar, Adyar', zone: zoneAdyar }
  ];

  const needCombinations = [
    ['RESCUE', 'MEDICAL'],
    ['FOOD', 'WATER'],
    ['MEDICAL', 'SHELTER'],
    ['RESCUE', 'FOOD', 'WATER'],
    ['FOOD'],
    ['WATER'],
    ['SHELTER'],
    ['MEDICAL'],
    ['RESCUE']
  ];

  const sources = ['APP', 'SMS', 'SOCIAL'];

  for (let i = 1; i <= 40; i++) {
    const loc = mockLocations[i % mockLocations.length];
    // Slightly jitter coords to create realistic clusters
    const jitterLat = loc.lat + (Math.random() - 0.5) * 0.003;
    const jitterLng = loc.lng + (Math.random() - 0.5) * 0.003;
    const needs = needCombinations[i % needCombinations.length];
    const source = sources[i % sources.length];
    const people = (i % 6) + 1;
    const elderly = i % 4 === 0 ? 1 : 0;
    const children = i % 3 === 0 ? 2 : 0;
    const pregnant = i === 7 ? 1 : 0;
    const disabled = i === 12 ? 1 : 0;

    // Simulate waiting times (some > 3 hours ago)
    const hoursAgo = (i % 5) * 1.5;
    const createdAt = new Date(Date.now() - hoursAgo * 3600 * 1000);

    const score = calculatePriorityScore({
      needs,
      peopleCount: people,
      elderlyCount: elderly,
      childrenCount: children,
      pregnantCount: pregnant,
      disabledCount: disabled,
      createdAt,
      inHighRiskZone: loc.zone.riskLevel === 'HIGH'
    });

    const isDuplicate = i === 2 || i === 8; // Introduce intentional duplicates for duplicate detection test

    await prisma.request.create({
      data: {
        uuid: `seed-req-uuid-${i}`,
        trackingId: generateTrackingId('CHN'),
        lat: isDuplicate ? mockLocations[0].lat + 0.0002 : jitterLat,
        lng: isDuplicate ? mockLocations[0].lng + 0.0001 : jitterLng,
        address: loc.address,
        needs: JSON.stringify(needs),
        peopleCount: people,
        elderlyCount: elderly,
        childrenCount: children,
        pregnantCount: pregnant,
        disabledCount: disabled,
        status: i > 35 ? 'RESOLVED' : (i > 30 ? 'IN_PROGRESS' : (i > 25 ? 'ASSIGNED' : (i > 15 ? 'VERIFIED' : 'REPORTED'))),
        priorityScore: score,
        source,
        phone: `+9198409${String(10000 + i).slice(1)}`,
        contactName: `Citizen ${i}`,
        medicalNotes: elderly > 0 ? 'Elderly family member needs dry shelter and warm food' : null,
        duplicateFlag: isDuplicate,
        duplicateConfidence: isDuplicate ? 0.91 : 0.0,
        zoneId: loc.zone.id,
        createdAt,
        originalCreatedAt: createdAt,
        syncedAt: new Date(),
        statusHistories: {
          create: {
            fromStatus: 'NONE',
            toStatus: 'REPORTED',
            changedByName: `Citizen ${i} via ${source}`,
            reason: `Emergency SOS submitted via ${source}`,
            timestamp: createdAt
          }
        }
      }
    });
  }

  console.log('[Seed] Database successfully seeded with:');
  console.log(' - 4 Core Users (Citizen, Volunteer, Coordinator, Admin)');
  console.log(' - 5 Additional Field Volunteers');
  console.log(' - 3 Chennai Flood Zones (Velachery, Tambaram, Adyar)');
  console.log(' - 10 Emergency Resources with stock inventory');
  console.log(' - 3 Flood Alerts');
  console.log(' - 40 Simulated Emergency Requests with priority scores');
}

seed()
  .catch((e) => {
    console.error('[Seed Error]', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
