const express = require('express');
const router = express.Router();
const bettingController = require('../controllers/bettingController');

router.get('/wallet', (req, res, next) => bettingController.getWallet(req, res, next));
router.post('/wallet/refill', (req, res, next) => bettingController.refillWallet(req, res, next));
router.get('/bets', (req, res, next) => bettingController.getBets(req, res, next));
router.post('/bets', (req, res, next) => bettingController.placeBet(req, res, next));
router.post('/bets/:betId/cashout', (req, res, next) => bettingController.cashOut(req, res, next));
router.get('/featured', (req, res, next) => bettingController.getFeaturedOdds(req, res, next));

module.exports = router;
