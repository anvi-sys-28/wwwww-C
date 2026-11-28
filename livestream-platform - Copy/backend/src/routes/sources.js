const express = require('express');
const router = express.Router();
const sourceController = require('../controllers/sourceController');
const { authenticate } = require('../middleware/auth');

router.get('/', sourceController.listSources);
router.post('/', authenticate, sourceController.createSource);
router.patch('/:id', authenticate, sourceController.updateSource);
router.delete('/:id', authenticate, sourceController.deleteSource);

module.exports = router;
