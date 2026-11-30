const prisma = require('../utils/prismaClient');

async function getProfile(req, res) {
  try {
    const household = await prisma.household.findUnique({
      where: { userId: req.user.id }
    });

    return res.json({ household: household || null });
  } catch (error) {
    console.error('[Household getProfile Error]', error);
    return res.status(500).json({ error: 'Failed to retrieve household profile' });
  }
}

async function upsertProfile(req, res) {
  try {
    const {
      headName,
      phone,
      address,
      lat,
      lng,
      totalMembers = 1,
      elderlyCount = 0,
      childrenCount = 0,
      pregnantCount = 0,
      disabledCount = 0,
      medicalNotes = ''
    } = req.body;

    if (!headName || !phone || !address) {
      return res.status(400).json({ error: 'Head name, phone, and address are required' });
    }

    const household = await prisma.household.upsert({
      where: { userId: req.user.id },
      update: {
        headName,
        phone,
        address,
        lat: lat ? parseFloat(lat) : null,
        lng: lng ? parseFloat(lng) : null,
        totalMembers: parseInt(totalMembers, 10) || 1,
        elderlyCount: parseInt(elderlyCount, 10) || 0,
        childrenCount: parseInt(childrenCount, 10) || 0,
        pregnantCount: parseInt(pregnantCount, 10) || 0,
        disabledCount: parseInt(disabledCount, 10) || 0,
        medicalNotes
      },
      create: {
        userId: req.user.id,
        headName,
        phone,
        address,
        lat: lat ? parseFloat(lat) : null,
        lng: lng ? parseFloat(lng) : null,
        totalMembers: parseInt(totalMembers, 10) || 1,
        elderlyCount: parseInt(elderlyCount, 10) || 0,
        childrenCount: parseInt(childrenCount, 10) || 0,
        pregnantCount: parseInt(pregnantCount, 10) || 0,
        disabledCount: parseInt(disabledCount, 10) || 0,
        medicalNotes
      }
    });

    return res.json({
      message: 'Household profile saved successfully',
      household
    });
  } catch (error) {
    console.error('[Household upsertProfile Error]', error);
    return res.status(500).json({ error: 'Failed to save household profile' });
  }
}

module.exports = {
  getProfile,
  upsertProfile
};
