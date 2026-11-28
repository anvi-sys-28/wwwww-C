const eventService = require('../services/eventService');

async function createEvent(req, res, next) {
  try {
    const result = await eventService.processIncomingEvent(req.body);
    if (!result.success) {
      return res.status(result.status || 400).json(result);
    }
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

async function listEvents(req, res, next) {
  try {
    const { matchId, eventType, limit, page } = req.query;
    const result = await eventService.getEvents({ matchId, eventType, limit, page });
    res.json({
      success: true,
      data: result.events,
      pagination: result.pagination
    });
  } catch (err) {
    next(err);
  }
}

async function getEventsByMatch(req, res, next) {
  try {
    const { matchId } = req.params;
    const { limit, page } = req.query;
    const result = await eventService.getEvents({ matchId, limit, page });
    res.json({
      success: true,
      matchId,
      data: result.events,
      pagination: result.pagination
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createEvent,
  listEvents,
  getEventsByMatch
};
