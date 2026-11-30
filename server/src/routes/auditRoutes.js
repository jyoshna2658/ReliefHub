const express = require('express');
const router = express.Router();
const auditController = require('../controllers/auditController');
const { authenticateToken, requireRoles } = require('../middleware/auth');

router.get('/', authenticateToken, requireRoles('COORDINATOR', 'ADMIN'), auditController.getAuditLogs);

module.exports = router;
