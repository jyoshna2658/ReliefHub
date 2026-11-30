const prisma = require('../utils/prismaClient');

async function getAuditLogs(req, res) {
  try {
    const { action, entityType, limit = 50 } = req.query;

    const logs = await prisma.auditLog.findMany({
      where: {
        action: action ? String(action) : undefined,
        entityType: entityType ? String(entityType) : undefined
      },
      orderBy: { timestamp: 'desc' },
      take: Math.min(parseInt(limit, 10) || 50, 100)
    });

    return res.json({ logs });
  } catch (error) {
    console.error('[Get Audit Logs Error]', error);
    return res.status(500).json({ error: 'Failed to retrieve audit logs' });
  }
}

module.exports = {
  getAuditLogs
};
