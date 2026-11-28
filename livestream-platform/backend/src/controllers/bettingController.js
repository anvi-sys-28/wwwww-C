const bettingService = require('../services/bettingService');
const oddsService = require('../services/oddsService');

class BettingController {
  async getWallet(req, res, next) {
    try {
      const wallet = await bettingService.getWallet();
      res.json({ success: true, data: wallet });
    } catch (err) {
      next(err);
    }
  }

  async refillWallet(req, res, next) {
    try {
      const { amount } = req.body;
      const wallet = await bettingService.refillWallet(amount || 10000);
      res.json({ success: true, data: wallet, message: 'Wallet successfully refilled with demo credits!' });
    } catch (err) {
      next(err);
    }
  }

  async placeBet(req, res, next) {
    try {
      const { matchId, matchName, market, selection, odds, stake } = req.body;
      const result = await bettingService.placeBet({
        matchId,
        matchName,
        market,
        selection,
        odds,
        stake
      });
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  async getBets(req, res, next) {
    try {
      const { status } = req.query;
      const bets = await bettingService.getBets(status);
      res.json({ success: true, data: bets });
    } catch (err) {
      next(err);
    }
  }

  async cashOut(req, res, next) {
    try {
      const { betId } = req.params;
      const result = await bettingService.cashOut(betId);
      res.json({ success: true, data: result, message: `Successfully cashed out ₹${result.cashoutAmount}!` });
    } catch (err) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  getFeaturedOdds(req, res, next) {
    try {
      const featured = bettingService.getFeaturedOdds();
      res.json({ success: true, data: featured });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new BettingController();
