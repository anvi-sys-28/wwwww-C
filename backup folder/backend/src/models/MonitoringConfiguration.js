const mongoose = require('mongoose');

const SelectorFieldSchema = new mongoose.Schema(
  {
    fieldName: { type: String, required: true },
    selector: { type: String, required: true },
    dataType: {
      type: String,
      enum: ['string', 'number', 'float'],
      default: 'string'
    },
    detectionMode: {
      type: String,
      enum: ['characterData', 'childList', 'attributes'],
      default: 'childList'
    },
    transform: { type: String, default: 'trim' }
  },
  { _id: false }
);

const MonitoringConfigurationSchema = new mongoose.Schema(
  {
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Source',
      required: false
    },
    monitoringName: {
      type: String,
      required: true,
      trim: true
    },
    targetUrl: {
      type: String,
      required: true,
      trim: true
    },
    selectors: [SelectorFieldSchema],
    enabled: {
      type: Boolean,
      default: true
    },
    configuration: {
      pollIntervalMs: { type: Number, default: 2000 },
      debounceMs: { type: Number, default: 300 },
      domainAllowlist: { type: [String], default: [] },
      backendDestination: { type: String, default: '/api/events' }
    }
  },
  {
    timestamps: true
  }
);

MonitoringConfigurationSchema.index({ monitoringName: 1 });
MonitoringConfigurationSchema.index({ targetUrl: 1 });

module.exports = mongoose.model('MonitoringConfiguration', MonitoringConfigurationSchema);
