const express = require('express');
const router = express.Router();
const householdController = require('../controllers/householdController');
const { authenticateToken } = require('../middleware/auth');

router.get('/profile', authenticateToken, householdController.getProfile);
router.post('/profile', authenticateToken, householdController.upsertProfile);

module.exports = router;
