const prisma = require('../utils/prismaClient');

async function getZones(req, res) {
  try {
    const zones = await prisma.floodZone.findMany({
      include: {
        _count: {
          select: { requests: true }
        }
      }
    });
    return res.json({ zones });
  } catch (error) {
    console.error('[Get Zones Error]', error);
    return res.status(500).json({ error: 'Failed to retrieve flood zones' });
  }
}

module.exports = {
  getZones
};
