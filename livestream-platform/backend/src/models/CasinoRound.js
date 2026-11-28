const mongoose = require('mongoose');

const CasinoRoundSchema = new mongoose.Schema(
  {
    gameId: {
      type: String,
      enum: ['roulette', 'andar-bahar'],
      required: true,
      index: true
    },
    roundId: {
      type: Number,
      required: true,
      index: true
    },
    winningOutcome: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    winningColor: {
      type: String,
      default: ''
    },
    totalWager: {
      type: Number,
      default: 0
    },
    totalPayout: {
      type: Number,
      default: 0
    },
    betsCount: {
      type: Number,
      default: 0
    },
    playersCount: {
      type: Number,
      default: 0
    },
    isManualOverride: {
      type: Boolean,
      default: false
    },
    videoUrl: {
      type: String,
      default: ''
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    settledAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true
  }
);

CasinoRoundSchema.index({ gameId: 1, settledAt: -1 });

module.exports = mongoose.model('CasinoRound', CasinoRoundSchema);
