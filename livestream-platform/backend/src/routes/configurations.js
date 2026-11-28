const express = require('express');
const router = express.Router();
const configController = require('../controllers/configController');
const { authenticate } = require('../middleware/auth');

router.get('/', configController.listConfigurations);
router.post('/', authenticate, configController.createConfiguration);
router.patch('/:id', authenticate, configController.updateConfiguration);
router.delete('/:id', authenticate, configController.deleteConfiguration);

module.exports = router;
