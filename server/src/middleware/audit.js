const prisma = require('../utils/prismaClient');

/**
 * Append-only audit logging function.
 * Cannot be edited or deleted.
 */
async function logAudit({
  userId = null,
  userName = 'System',
  userRole = 'SYSTEM',
  action,
  entityType = 'REQUEST',
  entityId = null,
  details = null,
  ipAddress = null
}) {
  try {
    return await prisma.auditLog.create({
      data: {
        userId,
        userName,
        userRole,
        action,
        entityType,
        entityId,
        details,
        ipAddress
      }
    });
  } catch (error) {
    console.error('[AuditLog Error] Failed to write audit record:', error.message);
  }
}

/**
 * Express middleware to log sensitive accesses (e.g. playing audio, viewing citizen phone numbers)
 */
function auditSensitiveAccess(action, entityType = 'REQUEST') {
  return async (req, res, next) => {
    if (req.user) {
      const entityId = req.params.id || req.params.requestId || null;
      const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
      
      logAudit({
        userId: req.user.id,
        userName: req.user.name,
        userRole: req.user.role,
        action,
        entityType,
        entityId,
        details: `Accessed sensitive data for ${entityType} ${entityId || ''}`,
        ipAddress: String(ip)
      });
    }
    next();
  };
}

module.exports = {
  logAudit,
  auditSensitiveAccess
};
