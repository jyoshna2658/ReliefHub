const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');

router.get('/', alertController.getActiveAlerts);
router.get('/nearby-help', alertController.getNearbyHelp);
router.get('/weather', alertController.getWeather);
router.get('/sms-logs', alertController.getSmsLogs);

module.exports = router;
