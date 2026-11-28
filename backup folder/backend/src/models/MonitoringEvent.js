const mongoose = require('mongoose');

const MonitoringEventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    sourceId: {
      type: String,
      required: true,
      index: true
    },
    matchId: {
      type: String,
      required: true,
      index: true
    },
    eventType: {
      type: String,
      required: true,
      index: true
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    sequenceNumber: {
      type: Number,
      default: 0
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true
  }
);

MonitoringEventSchema.index({ matchId: 1, timestamp: -1 });
MonitoringEventSchema.index({ timestamp: -1 });

module.exports = mongoose.model('MonitoringEvent', MonitoringEventSchema);
