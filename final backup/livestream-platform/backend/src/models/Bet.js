const mongoose = require('mongoose');

const betSchema = new mongoose.Schema({
  betId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userId: {
    type: String,
    default: 'demo-user',
    index: true
  },
  matchId: {
    type: String,
    required: true,
    index: true
  },
  matchName: {
    type: String,
    required: true
  },
  market: {
    type: String,
    default: 'MATCH_WINNER'
  },
  selection: {
    type: String,
    required: true
  },
  odds: {
    type: Number,
    required: true
  },
  stake: {
    type: Number,
    required: true
  },
  potentialPayout: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['PENDING', 'WON', 'LOST', 'CASHED_OUT'],
    default: 'PENDING',
    index: true
  },
  payout: {
    type: Number,
    default: 0
  },
  cashoutValue: {
    type: Number,
    default: 0
  },
  placedAt: {
    type: Date,
    default: Date.now
  },
  settledAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Bet', betSchema);
