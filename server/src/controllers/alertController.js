const prisma = require('../utils/prismaClient');
const { weatherAdapter } = require('../adapters/weatherAdapter');
const { smsAdapter } = require('../adapters/smsAdapter');

async function getActiveAlerts(req, res) {
  try {
    const alerts = await prisma.alert.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        zone: true
      }
    });

    return res.json({ alerts });
  } catch (error) {
    console.error('[Get Alerts Error]', error);
    return res.status(500).json({ error: 'Failed to retrieve emergency alerts' });
  }
}

async function getNearbyHelp(req, res) {
  try {
    // Return available shelters, food relief points, and medical camps
    const resources = await prisma.resource.findMany({
      where: {
        status: { in: ['AVAILABLE', 'ASSIGNED'] }
      },
      include: {
        inventory: true
      }
    });

    return res.json({ helpPoints: resources });
  } catch (error) {
    console.error('[Get Nearby Help Error]', error);
    return res.status(500).json({ error: 'Failed to retrieve help points' });
  }
}

async function getWeather(req, res) {
  try {
    const { lat, lng } = req.query;
    const weather = await weatherAdapter.getCurrentWeather(
      lat ? parseFloat(lat) : 13.0827,
      lng ? parseFloat(lng) : 80.2707
    );
    return res.json({ weather });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve weather advisory' });
  }
}

async function getSmsLogs(req, res) {
  return res.json({ logs: smsAdapter.getHistory() });
}

module.exports = {
  getActiveAlerts,
  getNearbyHelp,
  getWeather,
  getSmsLogs
};
