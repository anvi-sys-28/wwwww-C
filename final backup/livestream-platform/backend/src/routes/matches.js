const express = require('express');
const router = express.Router();
const matchController = require('../controllers/matchController');
const { authenticate } = require('../middleware/auth');

router.get('/', matchController.listMatches);
router.post('/sync-live', matchController.syncLiveMatches);
router.get('/:id', matchController.getMatch);
router.post('/', authenticate, matchController.createOrUpdateMatch);
router.post('/:id/comments', matchController.addComment);
router.post('/:id/comments/:commentId/like', matchController.likeComment);

module.exports = router;
