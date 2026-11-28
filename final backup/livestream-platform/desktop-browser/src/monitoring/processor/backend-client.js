const { io } = require('socket.io-client');

class BackendClient {
  constructor(apiBaseUrl = 'http://localhost:5000/api', socketUrl = 'http://localhost:5000') {
    this.apiBaseUrl = apiBaseUrl;
    this.socketUrl = socketUrl;
    this.socket = null;
    this.isConnected = false;
    this.eventQueue = [];
    this.sourceId = 'livestream-browser-01';
    this.onStatusChange = null;
  }

  setSourceInfo(sourceId, sourceName) {
    this.sourceId = sourceId;
    this.sourceName = sourceName;
  }

  connectSocket(onStatusChange) {
    this.onStatusChange = onStatusChange;
    if (this.socket) {
      this.socket.disconnect();
    }

    try {
      this.socket = io(this.socketUrl, {
        query: {
          type: 'browser_source',
          sourceId: this.sourceId,
          name: this.sourceName || 'LiveStream Browser'
        },
        reconnection: true,
        reconnectionDelay: 2000,
        reconnectionAttempts: Infinity
      });

      this.socket.on('connect', () => {
        this.isConnected = true;
        if (this.onStatusChange) this.onStatusChange('connected');
        this.flushQueue();
      });

      this.socket.on('disconnect', () => {
        this.isConnected = false;
        if (this.onStatusChange) this.onStatusChange('disconnected');
      });

      this.socket.on('connect_error', () => {
        this.isConnected = false;
        if (this.onStatusChange) this.onStatusChange('error');
      });
    } catch (err) {
      console.warn('[BackendClient] Socket connection error:', err.message);
    }
  }

  async sendEvent(eventPayload) {
    // Attempt REST POST to backend
    try {
      const response = await fetch(`${this.apiBaseUrl}/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(eventPayload)
      });

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }

      const result = await response.json();
      return { success: true, result };
    } catch (err) {
      console.warn(`[BackendClient] REST send failed (${err.message}). Buffering event.`);
      // Queue event for retry
      this.eventQueue.push(eventPayload);
      if (this.eventQueue.length > 50) {
        this.eventQueue.shift();
      }
      return { success: false, buffered: true, error: err.message };
    }
  }

  async syncLiveMatches(activeMatchesList) {
    try {
      const response = await fetch(`${this.apiBaseUrl}/matches/sync-live`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activeMatches: activeMatchesList })
      });
      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }
      return await response.json();
    } catch (err) {
      console.warn('[BackendClient] syncLiveMatches failed:', err.message);
      return { success: false, error: err.message };
    }
  }

  async flushQueue() {
    if (this.eventQueue.length === 0) return;
    const items = [...this.eventQueue];
    this.eventQueue = [];

    for (const item of items) {
      try {
        await fetch(`${this.apiBaseUrl}/events`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item)
        });
      } catch {
        this.eventQueue.push(item);
        break;
      }
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

module.exports = BackendClient;
