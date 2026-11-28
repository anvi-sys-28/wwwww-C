const mongoose = require('mongoose');

const CoinRequestSchema = new mongoose.Schema(
  {
    requestId: {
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
    currentBalance: {
      type: Number,
      default: 0
    },
    requestedAmount: {
      type: Number,
      required: true
    },
    allocatedAmount: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
      index: true
    },
    reason: {
      type: String,
      default: ''
    },
    adminNotes: {
      type: String,
      default: ''
    },
    reviewedAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('CoinRequest', CoinRequestSchema);
