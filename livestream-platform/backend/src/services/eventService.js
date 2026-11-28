const MonitoringEvent = require('../models/MonitoringEvent');
const { validateAndNormalizeEvent } = require('../validators/eventValidator');
const deduplicator = require('../utils/deduplicator');
const stateManager = require('./stateManager');
const matchService = require('./matchService');
const { broadcast } = require('../sockets/socketHandler');
const SOCKET_EVENTS = require('../sockets/events');
const logger = require('../utils/logger');

async function processIncomingEvent(rawEventBody) {
  // 1. Validate & Normalize
  const validation = validateAndNormalizeEvent(rawEventBody);
  if (!validation.isValid) {
    stateManager.recordError();
    logger.warn('Event validation failed', validation.errors);
    return {
      success: false,
      status: 400,
      errors: validation.errors
    };
  }

  const event = validation.event;

  // 2. Check for duplicate eventId
  if (deduplicator.isDuplicateEventId(event.eventId)) {
    stateManager.recordDuplicate();
    logger.debug(`Skipping duplicate eventId: ${event.eventId}`);
    return {
      success: true,
      duplicate: true,
      message: 'Event already processed (duplicate eventId)',
      eventId: event.eventId
    };
  }

  // 3. Check for duplicate state payload
  if (deduplicator.isDuplicateState(event.matchId, event.payload)) {
    stateManager.recordDuplicate();
    logger.debug(`Skipping unchanged state for matchId: ${event.matchId}`);
    return {
      success: true,
      duplicate: true,
      message: 'Event ignored: state is identical to last known state',
      eventId: event.eventId
    };
  }

  // 4. Assign sequence number if not set
  if (!event.sequenceNumber) {
    event.sequenceNumber = deduplicator.getNextSequence(event.matchId);
  }

  try {
    // 5. Persist to MongoDB
    const savedEvent = await MonitoringEvent.create(event);

    // 6. Update Match record
    const updatedMatch = await matchService.upsertMatchFromEvent(event);

    // 7. Update StateManager & touch source
    stateManager.touchSource(event.sourceId);
    stateManager.recordEvent(savedEvent.toObject());

    // 8. Broadcast to connected dashboard clients
    // Map eventType to corresponding socket event
    let socketEventName = SOCKET_EVENTS.DATA_EVENT;
    if (event.eventType === 'score_update') {
      socketEventName = SOCKET_EVENTS.SCORE_UPDATE;
    } else if (event.eventType === 'match_status_update') {
      socketEventName = SOCKET_EVENTS.MATCH_STATUS_UPDATE;
    }

    const broadcastPayload = {
      eventId: event.eventId,
      sourceId: event.sourceId,
      matchId: event.matchId,
      eventType: event.eventType,
      timestamp: event.timestamp,
      sequenceNumber: event.sequenceNumber,
      data: event.payload,
      match: updatedMatch
    };

    broadcast(socketEventName, broadcastPayload, event.matchId);

    logger.info(`✅ Event processed & broadcasted [${event.eventType}] Match: ${event.matchId} Seq: ${event.sequenceNumber}`);

    return {
      success: true,
      duplicate: false,
      event: savedEvent,
      match: updatedMatch
    };
  } catch (err) {
    stateManager.recordError();
    logger.error('Failed to persist or process event:', err.message);
    return {
      success: false,
      status: 500,
      errors: [err.message]
    };
  }
}

async function getEvents({ matchId, eventType, limit = 50, page = 1 }) {
  const query = {};
  if (matchId) query.matchId = matchId;
  if (eventType) query.eventType = eventType;

  const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
  const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
  const skip = (parsedPage - 1) * parsedLimit;

  const [events, total] = await Promise.all([
    MonitoringEvent.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .lean(),
    MonitoringEvent.countDocuments(query)
  ]);

  return {
    events,
    pagination: {
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit)
    }
  };
}

module.exports = {
  processIncomingEvent,
  getEvents
};
