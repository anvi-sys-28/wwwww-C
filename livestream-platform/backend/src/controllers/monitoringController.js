const stateManager = require('../services/stateManager');
const { broadcast } = require('../sockets/socketHandler');
const SOCKET_EVENTS = require('../sockets/events');

async function getMonitoringStatus(req, res) {
  const overview = stateManager.getOverview();
  const connectedSources = Array.from(stateManager.connectedSources.values());
  const activeSessions = Array.from(stateManager.activeMonitoringSessions.values());

  res.json({
    success: true,
    data: {
      overview,
      connectedSources,
      activeSessions
    }
  });
}

async function startSession(req, res) {
  const { sessionId, sourceId, matchId, targetUrl, monitoringName } = req.body;
  if (!sessionId) {
    return res.status(400).json({ success: false, error: 'sessionId is required' });
  }

  stateManager.startMonitoringSession(sessionId, {
    sessionId,
    sourceId: sourceId || 'default_source',
    matchId: matchId || 'unknown',
    targetUrl: targetUrl || '',
    monitoringName: monitoringName || 'Active Monitor'
  });

  broadcast(SOCKET_EVENTS.MONITORING_STARTED, {
    sessionId,
    sourceId,
    matchId,
    timestamp: new Date()
  });

  res.json({ success: true, message: 'Monitoring session registered' });
}

async function stopSession(req, res) {
  const { sessionId } = req.body;
  if (!sessionId) {
    return res.status(400).json({ success: false, error: 'sessionId is required' });
  }

  stateManager.stopMonitoringSession(sessionId);

  broadcast(SOCKET_EVENTS.MONITORING_STOPPED, {
    sessionId,
    timestamp: new Date()
  });

  res.json({ success: true, message: 'Monitoring session ended' });
}

module.exports = {
  getMonitoringStatus,
  startSession,
  stopSession
};
