const express = require('express');
const router = express.Router();
const multer = require('multer');
const requestController = require('../controllers/requestController');
const { optionalAuth, authenticateToken, requireRoles } = require('../middleware/auth');
const { auditSensitiveAccess } = require('../middleware/audit');

// Configure multer memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max for voice notes
  }
});

// Citizen SOS endpoints
router.post('/', optionalAuth, requestController.createRequest);
router.post('/upload-audio', upload.single('audio'), requestController.uploadAudio);
router.get('/track/:trackingId', optionalAuth, requestController.getByTrackingId);
router.post('/track/:trackingId/safe', optionalAuth, requestController.markSafe);

// Organization / Coordinator endpoints
router.get('/', optionalAuth, requestController.listRequests);
router.get('/:id', optionalAuth, requestController.getRequestById);
router.post('/:id/transition', authenticateToken, requireRoles('COORDINATOR', 'ADMIN'), requestController.transitionStatus);
router.post('/:id/audit-audio', authenticateToken, requireRoles('COORDINATOR', 'ADMIN'), requestController.logAudioPlayed);

module.exports = router;

