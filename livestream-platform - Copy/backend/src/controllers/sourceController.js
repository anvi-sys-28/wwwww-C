const Source = require('../models/Source');
const { validateSource } = require('../validators/sourceValidator');
const stateManager = require('../services/stateManager');

async function listSources(req, res, next) {
  try {
    const sources = await Source.find().sort({ createdAt: -1 });
    // Augment with real-time connection status from stateManager
    const augmented = sources.map(s => {
      const live = stateManager.connectedSources.get(s._id.toString()) || stateManager.connectedSources.get(s.name);
      return {
        ...s.toObject(),
        liveStatus: live ? live.status : 'offline',
        lastPing: live ? live.lastSeen : s.lastPing
      };
    });

    res.json({
      success: true,
      data: augmented
    });
  } catch (err) {
    next(err);
  }
}

async function createSource(req, res, next) {
  try {
    const validation = validateSource(req.body);
    if (!validation.isValid) {
      return res.status(400).json({ success: false, errors: validation.errors });
    }

    const newSource = await Source.create(req.body);
    res.status(201).json({
      success: true,
      data: newSource
    });
  } catch (err) {
    next(err);
  }
}

async function updateSource(req, res, next) {
  try {
    const { id } = req.params;
    const source = await Source.findByIdAndUpdate(id, { $set: req.body }, { new: true });
    if (!source) {
      return res.status(404).json({ success: false, error: 'Source not found' });
    }
    res.json({
      success: true,
      data: source
    });
  } catch (err) {
    next(err);
  }
}

async function deleteSource(req, res, next) {
  try {
    const { id } = req.params;
    const source = await Source.findByIdAndDelete(id);
    if (!source) {
      return res.status(404).json({ success: false, error: 'Source not found' });
    }
    res.json({
      success: true,
      message: 'Source deleted'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listSources,
  createSource,
  updateSource,
  deleteSource
};
