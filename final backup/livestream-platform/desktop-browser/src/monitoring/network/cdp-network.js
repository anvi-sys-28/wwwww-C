const { extractPermittedMetadata } = require('./sanitizer');

class CDPNetworkMonitor {
  constructor(webContents, onNetworkEvent) {
    this.webContents = webContents;
    this.onNetworkEvent = onNetworkEvent;
    this.isAttached = false;
    this.pendingRequests = new Map();
    this.domainAllowlist = ['localhost', '127.0.0.1'];
  }

  setDomainAllowlist(allowlist) {
    this.domainAllowlist = allowlist;
  }

  attach() {
    if (this.isAttached || !this.webContents || this.webContents.isDestroyed()) return;

    try {
      if (this.webContents.debugger.isAttached()) {
        this.isAttached = true;
        return;
      }

      this.webContents.debugger.attach('1.3');
      this.isAttached = true;

      this.webContents.debugger.sendCommand('Network.enable').catch(err => {
        console.warn('[CDP] Network.enable warning:', err.message);
      });

      this.webContents.debugger.on('message', (event, method, params) => {
        this.handleCDPMessage(method, params);
      });

      this.webContents.debugger.on('detach', () => {
        this.isAttached = false;
      });
    } catch (err) {
      console.warn(`[CDP] Safely bypassed debugger attach: ${err.message}`);
      this.isAttached = false;
    }
  }

  detach() {
    if (this.isAttached && this.webContents && !this.webContents.isDestroyed()) {
      try {
        this.webContents.debugger.detach();
      } catch (err) {
        // Ignored
      }
      this.isAttached = false;
      this.pendingRequests.clear();
    }
  }

  handleCDPMessage(method, params) {
    if (!this.onNetworkEvent) return;

    try {
      if (method === 'Network.requestWillBeSent') {
        const { requestId, request, timestamp, type } = params;
        this.pendingRequests.set(requestId, {
          requestId,
          url: request.url,
          method: request.method,
          headers: request.headers,
          startTime: timestamp,
          wallTime: new Date().toISOString(),
          type
        });

        const meta = extractPermittedMetadata({
          requestId,
          url: request.url,
          method: request.method,
          headers: request.headers,
          timestamp: new Date().toISOString(),
          type
        }, this.domainAllowlist);

        if (meta) {
          this.onNetworkEvent({ ...meta, eventStage: 'request' });
        }
      } else if (method === 'Network.responseReceived') {
        const { requestId, response, timestamp, type } = params;
        const pending = this.pendingRequests.get(requestId) || {};
        const duration = pending.startTime ? Math.round((timestamp - pending.startTime) * 1000) : null;

        const meta = extractPermittedMetadata({
          requestId,
          url: response.url,
          method: pending.method || 'GET',
          status: response.status,
          statusText: response.statusText,
          contentType: response.mimeType,
          headers: response.headers,
          timestamp: new Date().toISOString(),
          durationMs: duration,
          type: type || pending.type
        }, this.domainAllowlist);

        if (meta) {
          this.onNetworkEvent({ ...meta, eventStage: 'response' });
        }
      } else if (method === 'Network.webSocketCreated') {
        const { requestId, url } = params;
        const meta = extractPermittedMetadata({
          requestId,
          url,
          method: 'WS_OPEN',
          type: 'WebSocket',
          timestamp: new Date().toISOString(),
          isWebSocket: true
        }, this.domainAllowlist);

        if (meta) {
          this.onNetworkEvent({ ...meta, eventStage: 'ws_open' });
        }
      } else if (method === 'Network.webSocketFrameReceived') {
        const { requestId, response } = params;
        const meta = extractPermittedMetadata({
          requestId,
          url: 'ws://frame',
          method: 'WS_FRAME',
          type: 'WebSocket',
          timestamp: new Date().toISOString(),
          sizeBytes: response.payloadData?.length || 0,
          isWebSocket: true
        }, this.domainAllowlist);

        if (meta) {
          this.onNetworkEvent({ ...meta, eventStage: 'ws_frame' });
        }
      }
    } catch (err) {
      console.warn('[CDP] Message handling error:', err.message);
    }
  }
}

module.exports = CDPNetworkMonitor;
