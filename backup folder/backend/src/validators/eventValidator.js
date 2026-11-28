function validateAndNormalizeEvent(body) {
  const errors = [];

  if (!body || typeof body !== 'object') {
    return { isValid: false, errors: ['Request body must be a JSON object'] };
  }

  // eventId
  let eventId = body.eventId;
  if (!eventId || typeof eventId !== 'string') {
    errors.push('Field "eventId" is required and must be a string');
  }

  // source / sourceId
  const sourceId = body.sourceId || body.source;
  if (!sourceId || typeof sourceId !== 'string') {
    errors.push('Field "source" or "sourceId" is required and must be a string');
  }

  // eventType
  const eventType = body.eventType;
  const allowedEventTypes = [
    'score_update',
    'match_status_update',
    'data_event',
    'monitoring_started',
    'monitoring_stopped',
    'monitoring_error'
  ];
  if (!eventType || !allowedEventTypes.includes(eventType)) {
    errors.push(`Field "eventType" must be one of: ${allowedEventTypes.join(', ')}`);
  }

  // matchId
  const matchId = body.matchId;
  if (!matchId || typeof matchId !== 'string') {
    errors.push('Field "matchId" is required and must be a string');
  }

  // data / payload
  const rawPayload = body.data || body.payload;
  if (!rawPayload || typeof rawPayload !== 'object') {
    errors.push('Field "data" or "payload" is required and must be an object');
  }

  // timestamp
  let timestamp = body.timestamp ? new Date(body.timestamp) : new Date();
  if (isNaN(timestamp.getTime())) {
    timestamp = new Date();
  }

  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  // Clean and normalize payload fields
  const normalizedData = { ...rawPayload };

  // Numeric conversions for cricket scores
  if (normalizedData.runs !== undefined) {
    const r = parseInt(normalizedData.runs, 10);
    normalizedData.runs = isNaN(r) ? 0 : r;
  }
  if (normalizedData.wickets !== undefined) {
    const w = parseInt(normalizedData.wickets, 10);
    normalizedData.wickets = isNaN(w) ? 0 : w;
  }
  if (normalizedData.runRate !== undefined) {
    const rr = parseFloat(normalizedData.runRate);
    normalizedData.runRate = isNaN(rr) ? 0.0 : Math.round(rr * 100) / 100;
  }
  if (normalizedData.overs !== undefined) {
    normalizedData.overs = String(normalizedData.overs).trim();
  }
  if (normalizedData.matchStatus !== undefined) {
    normalizedData.matchStatus = String(normalizedData.matchStatus).toUpperCase().trim();
  }

  const normalizedEvent = {
    eventId: String(eventId).trim(),
    sourceId: String(sourceId).trim(),
    eventType,
    matchId: String(matchId).trim(),
    timestamp,
    payload: normalizedData,
    sequenceNumber: body.sequenceNumber || 0
  };

  return { isValid: true, event: normalizedEvent };
}

module.exports = { validateAndNormalizeEvent };
