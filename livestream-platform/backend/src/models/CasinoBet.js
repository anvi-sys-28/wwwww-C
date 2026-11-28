const mongoose = require('mongoose');

const CasinoBetSchema = new mongoose.Schema(
  {
    betId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    userId: {
      type: String,
      required: true,
      index: true
    },
    gameId: {
      type: String,
      enum: ['roulette', 'andar-bahar'],
      default: 'roulette',
      index: true
    },
    roundId: {
      type: Number,
      required: true,
      index: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    selection: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    label: {
      type: String,
      default: ''
    },
    odds: {
      type: Number,
      default: 1
    },
    payout: {
      type: Number,
      default: 0
    },
    won: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: ['PENDING', 'WON', 'LOST', 'CANCELLED'],
      default: 'PENDING',
      index: true
    },
    balanceBefore: {
      type: Number
    },
    balanceAfter: {
      type: Number
    },
    placedAt: {
      type: Date,
      default: Date.now
    },
    settledAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

CasinoBetSchema.index({ userId: 1, placedAt: -1 });
CasinoBetSchema.index({ gameId: 1, roundId: 1 });

module.exports = mongoose.model('CasinoBet', CasinoBetSchema);
