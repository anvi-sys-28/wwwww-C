const { v4: uuidv4 } = require('uuid');
const Bet = require('../models/Bet');
const oddsService = require('./oddsService');

class BettingService {
  constructor() {
    // Demo wallet state (synced in-memory for instant response)
    this.demoWallet = {
      userId: 'demo-user',
      balance: 10000.0,
      currency: 'INR',
      totalWagered: 0,
      totalWon: 0,
      lastRefilled: new Date()
    };
  }

  /**
   * Get current wallet balance
   */
  async getWallet() {
    return { ...this.demoWallet };
  }

  /**
   * Refill demo wallet with ₹10,000
   */
  async refillWallet(amount = 10000) {
    this.demoWallet.balance += Number(amount);
    this.demoWallet.lastRefilled = new Date();
    return { ...this.demoWallet };
  }

  /**
   * Place a new single or multi bet
   */
  async placeBet({ matchId, matchName, market = 'MATCH_WINNER', selection, odds, stake }) {
    const numStake = Number(stake);
    const numOdds = Number(odds);

    if (isNaN(numStake) || numStake <= 0) {
      throw new Error('Stake must be a valid positive number');
    }
    if (this.demoWallet.balance < numStake) {
      throw new Error(`Insufficient wallet balance. You have ₹${this.demoWallet.balance.toFixed(2)}, required ₹${numStake.toFixed(2)}`);
    }

    const potentialPayout = Number((numStake * numOdds).toFixed(2));
    const betId = `bet-${uuidv4().substring(0, 8)}`;

    // Deduct from wallet
    this.demoWallet.balance -= numStake;
    this.demoWallet.totalWagered += numStake;

    const betData = {
      betId,
      userId: this.demoWallet.userId,
      matchId: String(matchId || 'general'),
      matchName: matchName || 'Live Cricket Match',
      market,
      selection,
      odds: numOdds,
      stake: numStake,
      potentialPayout,
      status: 'PENDING',
      payout: 0,
      cashoutValue: Number((numStake * 0.92).toFixed(2)),
      placedAt: new Date()
    };

    let savedBet = betData;
    try {
      savedBet = await Bet.create(betData);
    } catch (err) {
      // In case MongoDB is in mock mode or error, return in-memory structure
      console.warn('[BettingService] MongoDB Bet save fallback to memory:', err.message);
    }

    return {
      bet: savedBet,
      wallet: { ...this.demoWallet }
    };
  }

  /**
   * Get user bets
   */
  async getBets(status) {
    try {
      const filter = { userId: this.demoWallet.userId };
      if (status) filter.status = status;
      const bets = await Bet.find(filter).sort({ createdAt: -1 }).limit(50);
      return bets;
    } catch (_) {
      return [];
    }
  }

  /**
   * Cash out an active pending bet
   */
  async cashOut(betId) {
    let bet = null;
    try {
      bet = await Bet.findOne({ betId });
    } catch (_) {}

    if (!bet) {
      throw new Error(`Bet not found with ID: ${betId}`);
    }

    if (bet.status !== 'PENDING') {
      throw new Error(`Cannot cash out. Bet is already ${bet.status}`);
    }

    // Calculate dynamic cashout value (e.g. 92% of potential payout or stake)
    const cashoutAmount = bet.cashoutValue > 0 ? bet.cashoutValue : Number((bet.stake * 0.92).toFixed(2));

    bet.status = 'CASHED_OUT';
    bet.payout = cashoutAmount;
    bet.settledAt = new Date();

    try {
      await bet.save();
    } catch (_) {}

    // Credit wallet
    this.demoWallet.balance += cashoutAmount;
    this.demoWallet.totalWon += cashoutAmount;

    return {
      bet,
      cashoutAmount,
      wallet: { ...this.demoWallet }
    };
  }

  /**
   * Get featured match cards with odds
   */
  getFeaturedOdds() {
    return oddsService.getDefaultFeaturedOdds();
  }
}

module.exports = new BettingService();
