const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    password: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ['USER', 'ADMIN'],
      default: 'USER'
    },
    coins: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED'],
      default: 'ACTIVE'
    },
    totalGames: {
      type: Number,
      default: 0
    },
    wins: {
      type: Number,
      default: 0
    },
    losses: {
      type: Number,
      default: 0
    },
    winRate: {
      type: Number,
      default: 0
    },
    totalWagered: {
      type: Number,
      default: 0
    },
    totalPayout: {
      type: Number,
      default: 0
    },
    netPnL: {
      type: Number,
      default: 0
    },
    gamesBreakdown: {
      roulette: { type: Number, default: 0 },
      andarBahar: { type: Number, default: 0 },
      cricket: { type: Number, default: 0 }
    },
    pendingRequestsCount: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

UserSchema.index({ userId: 1 });
UserSchema.index({ role: 1 });

module.exports = mongoose.model('User', UserSchema);
