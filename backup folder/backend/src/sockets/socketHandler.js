const logger = require('../utils/logger');
const stateManager = require('../services/stateManager');
const SOCKET_EVENTS = require('./events');

let ioInstance = null;

function initSocket(io) {
  ioInstance = io;

  io.on('connection', (socket) => {
    const clientType = socket.handshake.query.type || 'dashboard';
    const sourceId = socket.handshake.query.sourceId;

    logger.info(`Socket client connected [id=${socket.id}, type=${clientType}, source=${sourceId || 'none'}]`);

    if (clientType === 'browser_source' && sourceId) {
      stateManager.registerSource(sourceId, {
        name: socket.handshake.query.name || sourceId,
        ip: socket.handshake.address
      });
      // Broadcast source connected
      broadcast(SOCKET_EVENTS.SOURCE_CONNECTED, {
        sourceId,
        name: socket.handshake.query.name || sourceId,
        timestamp: new Date()
      });
    } else {
      // Dashboard client joins general room
      socket.join('dashboard_clients');

      // Send initial state snapshot for fast initial hydration
      socket.emit(SOCKET_EVENTS.INITIAL_STATE, {
        overview: stateManager.getOverview(),
        connectedSources: Array.from(stateManager.connectedSources.values()),
        activeSessions: Array.from(stateManager.activeMonitoringSessions.values()),
        matches: Array.from(stateManager.activeMatches.values()),
        recentEvents: stateManager.recentEvents.slice(0, 30)
      });
    }

    // Allow clients to join specific match rooms for targeted subscriptions
    socket.on('join_match', (matchId) => {
      if (matchId) {
        socket.join(`match:${matchId}`);
        logger.debug(`Socket ${socket.id} joined match:${matchId}`);
      }
    });

    socket.on('leave_match', (matchId) => {
      if (matchId) {
        socket.leave(`match:${matchId}`);
      }
    });

    // Handle monitoring heartbeat or manual status signals
    socket.on('source_ping', (data) => {
      const src = data?.sourceId || sourceId;
      if (src) {
        stateManager.touchSource(src);
      }
    });

    socket.on('disconnect', (reason) => {
      logger.info(`Socket client disconnected [id=${socket.id}, reason=${reason}]`);
      if (clientType === 'browser_source' && sourceId) {
        stateManager.unregisterSource(sourceId);
        broadcast(SOCKET_EVENTS.SOURCE_DISCONNECTED, {
          sourceId,
          timestamp: new Date(),
          reason
        });
      }
    });
  });

  return io;
}

function broadcast(eventType, data, matchId = null) {
  if (!ioInstance) return;

  // Broadcast to all dashboard clients
  ioInstance.to('dashboard_clients').emit(eventType, data);

  // If match-specific, also emit to that match room
  if (matchId) {
    ioInstance.to(`match:${matchId}`).emit(eventType, data);
  }

  // Also emit globally for any general listeners
  ioInstance.emit(eventType, data);
}

function getIO() {
  return ioInstance;
}

module.exports = {
  initSocket,
  broadcast,
  getIO
};
