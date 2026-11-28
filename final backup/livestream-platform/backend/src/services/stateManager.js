class StateManager {
  constructor() {
    this.connectedSources = new Map(); // sourceId -> { sourceId, name, connectedAt, lastSeen, ip, activeSessions }
    this.activeMonitoringSessions = new Map(); // sessionId -> { sessionId, sourceId, matchId, targetUrl, startedAt }
    this.activeMatches = new Map(); // matchId -> matchObj
    this.recentEvents = []; // rolling buffer of latest 100 events
    this.stats = {
      totalEventsReceived: 0,
      totalDuplicatesSkipped: 0,
      totalErrors: 0,
      startedAt: new Date()
    };
  }

  registerSource(sourceId, meta = {}) {
    this.connectedSources.set(sourceId, {
      sourceId,
      name: meta.name || sourceId,
      connectedAt: meta.connectedAt || new Date(),
      lastSeen: new Date(),
      ip: meta.ip || '127.0.0.1',
      activeSessions: 1,
      status: 'connected'
    });
  }

  unregisterSource(sourceId) {
    if (this.connectedSources.has(sourceId)) {
      const src = this.connectedSources.get(sourceId);
      src.status = 'disconnected';
      src.disconnectedAt = new Date();
    }
  }

  touchSource(sourceId) {
    const src = this.connectedSources.get(sourceId);
    if (src) {
      src.lastSeen = new Date();
      src.status = 'connected';
    } else {
      this.registerSource(sourceId);
    }
  }

  startMonitoringSession(sessionId, sessionData) {
    this.activeMonitoringSessions.set(sessionId, {
      ...sessionData,
      startedAt: new Date(),
      status: 'active'
    });
  }

  stopMonitoringSession(sessionId) {
    this.activeMonitoringSessions.delete(sessionId);
  }

  updateMatchState(matchId, matchData) {
    this.activeMatches.set(matchId, {
      ...matchData,
      lastUpdated: new Date()
    });
  }

  recordEvent(event) {
    this.stats.totalEventsReceived++;
    this.recentEvents.unshift(event);
    if (this.recentEvents.length > 200) {
      this.recentEvents.pop();
    }
  }

  recordDuplicate() {
    this.stats.totalDuplicatesSkipped++;
  }

  recordError() {
    this.stats.totalErrors++;
  }

  getOverview() {
    return {
      connectedSourcesCount: Array.from(this.connectedSources.values()).filter(s => s.status === 'connected').length,
      activeMonitoringSessionsCount: this.activeMonitoringSessions.size,
      activeMatchesCount: this.activeMatches.size,
      totalEventsReceived: this.stats.totalEventsReceived,
      totalDuplicatesSkipped: this.stats.totalDuplicatesSkipped,
      totalErrors: this.stats.totalErrors,
      latestUpdateTimestamp: this.recentEvents[0]?.timestamp || null,
      uptimeSeconds: Math.floor((Date.now() - this.stats.startedAt.getTime()) / 1000)
    };
  }
}

module.exports = new StateManager();
