const express = require('express');
const router = express.Router();
const monitoringController = require('../controllers/monitoringController');

router.get('/status', monitoringController.getMonitoringStatus);
router.post('/session/start', monitoringController.startSession);
router.post('/session/stop', monitoringController.stopSession);

module.exports = router;
