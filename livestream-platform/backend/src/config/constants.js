module.exports = {
  SOURCE_TYPES: {
    CRICKET_FEED: 'cricket_feed',
    DOM_MONITOR: 'dom_monitor',
    AUTHORIZED_API: 'authorized_api',
    LIVE_STREAM: 'live_stream'
  },
  SOURCE_STATUS: {
    ACTIVE: 'active',
    INACTIVE: 'inactive',
    PAUSED: 'paused',
    ERROR: 'error'
  },
  MATCH_STATUS: {
    UPCOMING: 'UPCOMING',
    LIVE: 'LIVE',
    INNINGS_BREAK: 'INNINGS_BREAK',
    COMPLETED: 'COMPLETED',
    DELAYED: 'DELAYED'
  },
  EVENT_TYPES: {
    SCORE_UPDATE: 'score_update',
    MATCH_STATUS_UPDATE: 'match_status_update',
    DATA_EVENT: 'data_event',
    MONITORING_STARTED: 'monitoring_started',
    MONITORING_STOPPED: 'monitoring_stopped',
    SOURCE_CONNECTED: 'source_connected',
    SOURCE_DISCONNECTED: 'source_disconnected',
    MONITORING_ERROR: 'monitoring_error'
  },
  SOCKET_ROOMS: {
    DASHBOARD: 'dashboard_clients',
    MATCH_PREFIX: 'match:'
  }
};
