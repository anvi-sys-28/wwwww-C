const MonitoringConfiguration = require('../models/MonitoringConfiguration');

async function listConfigurations(req, res, next) {
  try {
    const configs = await MonitoringConfiguration.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      data: configs
    });
  } catch (err) {
    next(err);
  }
}

async function createConfiguration(req, res, next) {
  try {
    const { monitoringName, targetUrl, selectors, enabled, configuration } = req.body;
    if (!monitoringName || !targetUrl) {
      return res.status(400).json({ success: false, error: 'monitoringName and targetUrl are required' });
    }

    const config = await MonitoringConfiguration.create({
      monitoringName,
      targetUrl,
      selectors: selectors || [],
      enabled: enabled !== undefined ? enabled : true,
      configuration: configuration || {}
    });

    res.status(201).json({
      success: true,
      data: config
    });
  } catch (err) {
    next(err);
  }
}

async function updateConfiguration(req, res, next) {
  try {
    const { id } = req.params;
    const config = await MonitoringConfiguration.findByIdAndUpdate(id, { $set: req.body }, { new: true });
    if (!config) {
      return res.status(404).json({ success: false, error: 'Configuration not found' });
    }
    res.json({
      success: true,
      data: config
    });
  } catch (err) {
    next(err);
  }
}

async function deleteConfiguration(req, res, next) {
  try {
    const { id } = req.params;
    const config = await MonitoringConfiguration.findByIdAndDelete(id);
    if (!config) {
      return res.status(404).json({ success: false, error: 'Configuration not found' });
    }
    res.json({
      success: true,
      message: 'Configuration deleted'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listConfigurations,
  createConfiguration,
  updateConfiguration,
  deleteConfiguration
};
