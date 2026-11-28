const mongoose = require('mongoose');
const { SOURCE_TYPES, SOURCE_STATUS } = require('../config/constants');

const SourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    websiteUrl: {
      type: String,
      required: true,
      trim: true
    },
    sourceType: {
      type: String,
      enum: Object.values(SOURCE_TYPES),
      default: SOURCE_TYPES.DOM_MONITOR
    },
    status: {
      type: String,
      enum: Object.values(SOURCE_STATUS),
      default: SOURCE_STATUS.ACTIVE
    },
    authorized: {
      type: Boolean,
      default: true
    },
    description: {
      type: String,
      default: ''
    },
    lastPing: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

SourceSchema.index({ status: 1 });
SourceSchema.index({ name: 1 });

module.exports = mongoose.model('Source', SourceSchema);
