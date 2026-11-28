const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventController');
const { authenticate } = require('../middleware/auth');
const { rateLimiter } = require('../middleware/rateLimiter');

router.post('/', rateLimiter({ max: 600 }), authenticate, eventController.createEvent);
router.get('/', eventController.listEvents);
router.get('/:matchId', eventController.getEventsByMatch);

module.exports = router;
