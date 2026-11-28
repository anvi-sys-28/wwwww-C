const { WebContentsView, BrowserView } = require('electron');
const path = require('path');
const fs = require('fs');
const CDPNetworkMonitor = require('../monitoring/network/cdp-network');
const StateTracker = require('../monitoring/processor/state-tracker');
const { formatScoreEvent } = require('../monitoring/processor/event-formatter');

function getOfflineLandingHtml(failedUrl) {
  return `data:text/html;charset=utf-8,` + encodeURIComponent(`
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      margin: 0;
      padding: 0;
      background: #090e1a;
      color: #f1f5f9;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      box-sizing: border-box;
      padding: 24px;
      text-align: center;
    }
    .card {
      background: #111827;
      border: 1px solid #1e293b;
      border-radius: 16px;
      padding: 36px 32px;
      max-width: 580px;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .icon {
      font-size: 42px;
      margin-bottom: 16px;
    }
    h2 {
      margin: 0 0 10px;
      font-size: 22px;
      color: #38bdf8;
    }
    p {
      color: #94a3b8;
      font-size: 13px;
      line-height: 1.6;
      margin: 8px 0;
    }
    .url-tag {
      font-family: monospace;
      background: #020617;
      border: 1px solid #1e293b;
      padding: 4px 10px;
      border-radius: 6px;
      color: #f43f5e;
      display: inline-block;
      margin: 10px 0;
      font-size: 12px;
    }
    .steps {
      background: #090e1a;
      border: 1px solid #1e293b;
      border-radius: 8px;
      padding: 16px;
      text-align: left;
      margin: 16px 0;
      font-size: 12px;
    }
    .steps ol {
      margin: 0;
      padding-left: 20px;
      color: #cbd5e1;
    }
    .steps li {
      margin-bottom: 8px;
    }
    .code {
      font-family: monospace;
      color: #06b6d4;
      background: rgba(6, 182, 212, 0.1);
      padding: 2px 6px;
      border-radius: 4px;
    }
    .btn {
      background: #0284c7;
      color: #fff;
      border: none;
      padding: 10px 22px;
      font-size: 13px;
      font-weight: 600;
      border-radius: 8px;
      cursor: pointer;
      transition: background 0.2s;
    }
    .btn:hover {
      background: #0369a1;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">🏏</div>
    <h2>LiveStream Destination Standby</h2>
    <p>Target feed source is waiting for connection at:</p>
    <div class="url-tag">${failedUrl || 'http://localhost:4000/cricket-live'}</div>
    
    <div class="steps">
      <div style="font-weight: bold; color: #38bdf8; margin-bottom: 6px;">How to start the authorized test feed:</div>
      <ol>
        <li>Open a terminal and start the test cricket source: <br/><span class="code">cd livestream-platform/test-source && npm start</span></li>
        <li>Or launch everything at once: <br/><span class="code">.\\start-all.ps1</span> (or <span class="code">start-all.bat</span>)</li>
        <li>You can also type any web URL in the top address bar to monitor external authorized sites.</li>
      </ol>
    </div>

    <button class="btn" onclick="location.href='${failedUrl || 'http://localhost:4000/cricket-live'}'">Retry Connection</button>
  </div>
</body>
</html>
`);
}

class ViewManager {
  constructor(mainWindow, backendClient, defaultConfig) {
    this.mainWindow = mainWindow;
    this.backendClient = backendClient;
    this.config = defaultConfig;
    this.tabs = new Map();
    this.activeTabId = null;
    this.devPanelOpen = true;
    this.devPanelWidth = 480;
    this.navHeight = 78;

    // Load scripts to inject
    this.pickerScript = fs.readFileSync(path.join(__dirname, '../preload/injected-picker.js'), 'utf8');
    this.observerScript = fs.readFileSync(path.join(__dirname, '../preload/injected-observer.js'), 'utf8');
    this.hasAutoOpenedHubMatches = false;
    this.startMultiTabStreaming();
    this.startHubDiscoveryPolling();
  }

  createTab(initialUrl = 'https://crex.com/') {
    const tabId = 'tab_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);

    let view;
    if (typeof WebContentsView !== 'undefined') {
      view = new WebContentsView({
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
          backgroundThrottling: false
        }
      });
      if (this.mainWindow.contentView && typeof this.mainWindow.contentView.addChildView === 'function') {
        this.mainWindow.contentView.addChildView(view);
      }
    } else {
      view = new BrowserView({
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
          backgroundThrottling: false
        }
      });
      this.mainWindow.addBrowserView(view);
    }

    const stateTracker = new StateTracker();

    // Automatically route popups, target="_blank" and window.open to internal tabs
    if (view.webContents.setWindowOpenHandler) {
      view.webContents.setWindowOpenHandler(({ url }) => {
        this.createTab(url);
        return { action: 'deny' };
      });
    }

    // Setup CDP Network Monitor
    const cdpMonitor = new CDPNetworkMonitor(view.webContents, (netEvent) => {
      if (!this.mainWindow.isDestroyed()) {
        this.mainWindow.webContents.send('monitoring:network-event', { tabId, ...netEvent });
      }
    });

    const tabData = {
      id: tabId,
      view,
      url: initialUrl,
      title: 'Loading...',
      matchId: null,
      cdpMonitor,
      stateTracker,
      monitoredFields: new Map(),
      isLoading: false,
      hasLoadFailed: false
    };

    this.tabs.set(tabId, tabData);

    // Wire up view navigation events
    this.setupViewEvents(tabData);

    // Switch to this new tab
    this.switchTab(tabId);

    // Load URL
    console.log('[ViewManager] createTab loading:', initialUrl);
    view.webContents.loadURL(initialUrl).catch(err => {
      console.warn(`[ViewManager] Failed to load ${initialUrl}: ${err.message}`);
    });

    return tabId;
  }

  setupViewEvents(tabData) {
    const { view, id, cdpMonitor } = tabData;

    view.webContents.on('did-start-loading', () => {
      tabData.isLoading = true;
      tabData.hasLoadFailed = false;
      this.notifyTabUpdated(tabData);
    });

    view.webContents.on('dom-ready', () => {
      this.ensureObserverInjected(tabData);
    });

    view.webContents.on('did-stop-loading', async () => {
      tabData.isLoading = false;
      const currentUrl = view.webContents.getURL();
      console.log('[ViewManager] did-stop-loading:', currentUrl);
      tabData.url = currentUrl;
      tabData.title = view.webContents.getTitle() || 'Cricket Live';

      // Detect matchId for this tab from URL or DOM
      let detectedId = null;
      try {
        const parsed = new URL(currentUrl);
        detectedId = parsed.searchParams.get('matchId') || parsed.searchParams.get('id');
      } catch (e) {}

      // If CREX match URL: e.g. /cricket-live-score/rocks-vs-war-64th-t20-csa-pro-t20-cup-2026-match-updates-150C
      if (!detectedId && currentUrl.includes('/cricket-live-score/')) {
        const matchSlug = currentUrl.match(/\/cricket-live-score\/([^?#/]+)/);
        if (matchSlug && matchSlug[1] && matchSlug[1] !== 'cricket-live-score') {
          const fullSlug = matchSlug[1];
          const parts = fullSlug.split('-');
          const lastPart = parts[parts.length - 1];
          detectedId = (lastPart && lastPart.length <= 6) ? `match-crex-${lastPart}` : fullSlug;
        }
      }

      tabData.matchId = detectedId;

      // Attach CDP and inject observer only if page actually loaded successfully
      if (!tabData.hasLoadFailed && currentUrl && /^https?:\/\//i.test(currentUrl)) {
        cdpMonitor.attach();

        this.ensureObserverInjected(tabData).then(() => {
          this.reapplyMonitors(tabData);
        }).catch(() => {});
      }

      // When opened at https://crex.com/ home, first discover ongoing live matches, then navigate to Live tab (/cricket-live-score)
      const isCrexHome = currentUrl === 'https://crex.com/' || currentUrl === 'https://crex.com' || /^https?:\/\/(?:www\.)?crex\.com\/?$/i.test(currentUrl);
      if (isCrexHome) {
        // 1. Discover ongoing live matches immediately from homepage
        setTimeout(() => {
          if (!view.webContents.isDestroyed()) {
            this.discoverAndOpenOngoingLiveMatches(view).catch(() => {});
          }
        }, 800);

        // 2. Click or navigate to Live tab towards right of Top Matches
        setTimeout(async () => {
          try {
            if (!view.webContents.isDestroyed()) {
              await view.webContents.executeJavaScript(`
                (function() {
                  const liveTab = document.querySelector('a[href*="/cricket-live-score"], .matchTab[routerlink*="/cricket-live-score"], .matchTab[href*="/cricket-live-score"]');
                  if (liveTab) {
                    liveTab.click();
                  }
                })()
              `).catch(() => {});

              setTimeout(() => {
                if (!view.webContents.isDestroyed()) {
                  const urlNow = view.webContents.getURL();
                  if (urlNow === 'https://crex.com/' || urlNow === 'https://crex.com') {
                    view.webContents.loadURL('https://crex.com/cricket-live-score').catch(() => {});
                  }
                }
              }, 1200);
            }
          } catch (e) {}
        }, 2200);
      }

      // Automatically discover and open ongoing live matches if this is the multi-match directory
      if (currentUrl.includes('/cricket-live-score') && !currentUrl.includes('/cricket-live-score/')) {
        setTimeout(() => {
          this.discoverAndOpenOngoingLiveMatches(view).catch(() => {});
        }, 1500);
      }

      this.notifyTabUpdated(tabData);
      this.notifyNavState(tabData);
    });

    view.webContents.on('page-title-updated', (e, title) => {
      tabData.title = title;
      this.notifyTabUpdated(tabData);
    });

    view.webContents.on('did-fail-load', (e, errorCode, errorDescription, validatedURL) => {
      // Ignore abort/redirect codes
      if (errorCode === -3) return;

      // If CREX had a temporary load error, retry reloading after 2 seconds
      if (validatedURL && /crex\.com/i.test(validatedURL)) {
        setTimeout(() => {
          if (!view.webContents.isDestroyed()) {
            view.webContents.loadURL(validatedURL).catch(() => {});
          }
        }, 2000);
        return;
      }

      tabData.isLoading = false;
      tabData.hasLoadFailed = true;
      tabData.title = 'Offline / Standby';

      // Load friendly local fallback page instead of blank blue screen
      setTimeout(() => {
        if (!view.webContents.isDestroyed()) {
          view.webContents.loadFile(path.join(__dirname, '../renderer/offline-hub.html')).catch(() => {});
        }
      }, 50);

      this.notifyTabUpdated(tabData);
      this.notifyNavState(tabData, errorDescription);
    });

    // Intercept console messages for DOM mutations and element picker
    view.webContents.on('console-message', (e) => {
      const msg = e.message;
      if (typeof msg === 'string') {
        if (msg.startsWith('__LIVESTREAM_DOM_MUTATION__')) {
          const jsonStr = msg.replace('__LIVESTREAM_DOM_MUTATION__', '').trim();
          try {
            const data = JSON.parse(jsonStr);
            this.handleDomMutation(tabData, data);
          } catch {}
        } else if (msg.startsWith('__LIVESTREAM_ELEMENT_PICKED__')) {
          const jsonStr = msg.replace('__LIVESTREAM_ELEMENT_PICKED__', '').trim();
          try {
            const data = JSON.parse(jsonStr);
            this.mainWindow.webContents.send('monitoring:element-picked', data);
          } catch {}
        }
      }
    });
  }

  reapplyMonitors(tabData) {
    const defaultSelectors = this.config.defaultSelectors || [];
    for (const sel of defaultSelectors) {
      tabData.monitoredFields.set(sel.fieldName, sel);
      tabData.view.webContents.executeJavaScript(
        `window.__livestreamObserverEngine && window.__livestreamObserverEngine.startObservingTarget(${JSON.stringify(sel)})`
      ).catch(() => {});
    }
  }

  async handleDomMutation(tabData, mutationData) {
    this.mainWindow.webContents.send('monitoring:dom-mutation', mutationData);

    try {
      if (!tabData || !tabData.matchId || !tabData.view || tabData.view.webContents.isDestroyed()) return;
      const selectorsList = Array.from(tabData.monitoredFields.values());
      const detailed = await tabData.view.webContents.executeJavaScript(
        `window.__livestreamObserverEngine ? window.__livestreamObserverEngine.extractDetailedValues(${JSON.stringify(selectorsList)}) : null`
      );

      const payload = (detailed && detailed.payload) ? { ...detailed.payload } : {};
      const title = !tabData.view.webContents.isDestroyed() ? tabData.view.webContents.getTitle() : (tabData.title || '');
      const parsed = this.parseCrexMatchInfo(title, tabData.url);

      if (parsed) {
        if (!payload.batting_team || payload.batting_team === 'Team A') payload.batting_team = parsed.teamA;
        if (!payload.bowling_team || payload.bowling_team === 'Team B') payload.bowling_team = parsed.teamB;
        if (payload.runs === null || payload.runs === undefined) payload.runs = parsed.runs;
        if (payload.wickets === null || payload.wickets === undefined) payload.wickets = parsed.wickets;
        if (!payload.overs || payload.overs === '0.0') payload.overs = parsed.overs;
        if (!payload.match_name) payload.match_name = parsed.matchName;
        if (parsed.series) payload.seriesName = parsed.series;
        if (parsed.format) payload.format = parsed.format;
        if (parsed.venue) payload.venue = parsed.venue;
      }

      if (!payload || payload.runs === null || payload.runs === undefined) return;

      if (tabData.stateTracker && tabData.stateTracker.hasChanged(payload)) {
        const seq = tabData.stateTracker.getSequence();
        const event = formatScoreEvent({
          sourceId: this.config.defaultSourceId || 'desktop-browser-01',
          matchId: tabData.matchId,
          extractedFields: payload,
          sequenceNumber: seq
        });

        const sendResult = await this.backendClient.sendEvent(event);

        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
          this.mainWindow.webContents.send('monitoring:data-event-generated', {
            event,
            sendResult
          });
        }
      }
    } catch (err) {
      console.warn('[ViewManager] Error processing mutation:', err.message);
    }
  }

  switchTab(tabId) {
    const tabData = this.tabs.get(tabId);
    if (!tabData) return;

    for (const [id, t] of this.tabs.entries()) {
      if (id !== tabId) {
        t.view.setBounds({ x: 0, y: 0, width: 0, height: 0 });
      }
    }

    this.activeTabId = tabId;
    this.updateBounds();
    this.notifyNavState(tabData);
  }

  closeTab(tabId) {
    const tabData = this.tabs.get(tabId);
    if (!tabData) return;

    tabData.cdpMonitor.detach();
    if (this.mainWindow.contentView && typeof this.mainWindow.contentView.removeChildView === 'function') {
      this.mainWindow.contentView.removeChildView(tabData.view);
    } else if (typeof this.mainWindow.removeBrowserView === 'function') {
      this.mainWindow.removeBrowserView(tabData.view);
    }

    this.tabs.delete(tabId);

    if (this.activeTabId === tabId) {
      const nextTab = this.tabs.keys().next().value;
      if (nextTab) {
        this.switchTab(nextTab);
      } else {
        this.activeTabId = null;
      }
    }
  }

  getActiveTab() {
    return this.tabs.get(this.activeTabId);
  }

  updateBounds() {
    const active = this.getActiveTab();
    if (!active || !this.mainWindow || this.mainWindow.isDestroyed()) return;

    const bounds = this.mainWindow.getContentBounds();
    const panelWidth = this.devPanelOpen ? this.devPanelWidth : 0;
    const viewWidth = Math.max(bounds.width - panelWidth, 100);
    const viewHeight = Math.max(bounds.height - this.navHeight, 100);

    active.view.setBounds({
      x: 0,
      y: this.navHeight,
      width: viewWidth,
      height: viewHeight
    });
  }

  setDevPanelState(isOpen, width) {
    this.devPanelOpen = isOpen;
    if (width) this.devPanelWidth = width;
    this.updateBounds();
  }

  async ensureObserverInjected(tabData) {
    if (!tabData || !tabData.view || tabData.view.webContents.isDestroyed()) return;
    try {
      // Reload freshest observer script
      const script = fs.readFileSync(path.join(__dirname, '../preload/injected-observer.js'), 'utf8');
      await tabData.view.webContents.executeJavaScript(script);
    } catch (e) {
      console.warn('[ViewManager] Error injecting observer script:', e.message);
    }
  }

  async startElementPicker(targetField = null) {
    const active = this.getActiveTab();
    if (!active || active.view.webContents.isDestroyed()) return;
    try {
      const pickerScript = fs.readFileSync(path.join(__dirname, '../preload/injected-picker.js'), 'utf8');
      if (targetField) {
        await active.view.webContents.executeJavaScript(
          `window.__livestreamPickerTargetField = ${JSON.stringify(targetField)};`
        );
      }
      await active.view.webContents.executeJavaScript(pickerScript);
    } catch (err) {
      console.warn('[ViewManager] Error activating picker:', err.message);
    }
  }

  async testSelector(selector) {
    const active = this.getActiveTab();
    if (!active || active.view.webContents.isDestroyed()) {
      return { valid: false, matched: false, matchCount: 0, previewText: null, error: 'No active browser tab found' };
    }
    await this.ensureObserverInjected(active);
    try {
      return await active.view.webContents.executeJavaScript(
        `window.__livestreamObserverEngine ? window.__livestreamObserverEngine.testSelector(${JSON.stringify(selector)}) : { valid: false, matched: false, matchCount: 0, error: 'Observer engine not loaded in page' }`
      );
    } catch (err) {
      return { valid: false, matched: false, matchCount: 0, previewText: null, error: err.message };
    }
  }

  addDomMonitor(config) {
    const active = this.getActiveTab();
    if (!active) return false;

    active.monitoredFields.set(config.fieldName, config);
    active.view.webContents.executeJavaScript(
      `window.__livestreamObserverEngine && window.__livestreamObserverEngine.startObservingTarget(${JSON.stringify(config)})`
    ).catch(() => {});
    return true;
  }

  removeDomMonitor(selector) {
    const active = this.getActiveTab();
    if (!active) return;
    for (const [k, v] of active.monitoredFields.entries()) {
      if (v.selector === selector) {
        active.monitoredFields.delete(k);
        break;
      }
    }
    active.view.webContents.executeJavaScript(
      `window.__livestreamObserverEngine && window.__livestreamObserverEngine.stopObservingTarget(${JSON.stringify(selector)})`
    ).catch(() => {});
  }

  pauseDomMonitor(selector, paused) {
    const active = this.getActiveTab();
    if (!active) return;
    active.view.webContents.executeJavaScript(
      `window.__livestreamObserverEngine && window.__livestreamObserverEngine.pauseTarget(${JSON.stringify(selector)}, ${Boolean(paused)})`
    ).catch(() => {});
  }

  getFieldMappings() {
    const active = this.getActiveTab();
    if (!active) return [];
    if (active.monitoredFields.size === 0) {
      this.reapplyMonitors(active);
    }
    return Array.from(active.monitoredFields.values());
  }

  async setFieldMappings(mappings = []) {
    const active = this.getActiveTab();
    if (!active) return false;

    await this.ensureObserverInjected(active);

    for (const item of mappings) {
      if (item && item.fieldName) {
        if (item.selector) {
          active.monitoredFields.set(item.fieldName, item);
          active.view.webContents.executeJavaScript(
            `window.__livestreamObserverEngine && window.__livestreamObserverEngine.startObservingTarget(${JSON.stringify(item)})`
          ).catch(() => {});
        } else {
          active.monitoredFields.delete(item.fieldName);
        }
      }
    }
    return true;
  }

  async extractDetailedNow(customList = null) {
    const active = this.getActiveTab();
    const defaultNullPayload = {
      match_name: null,
      batting_team: null,
      bowling_team: null,
      runs: null,
      wickets: null,
      overs: null,
      run_rate: null,
      match_status: null
    };

    if (!active || active.view.webContents.isDestroyed()) {
      return {
        payload: defaultNullPayload,
        debug: [],
        error: 'No active browser tab found'
      };
    }

    await this.ensureObserverInjected(active);

    if (customList && Array.isArray(customList) && customList.length > 0) {
      for (const item of customList) {
        if (item && item.fieldName) {
          active.monitoredFields.set(item.fieldName, item);
          if (item.selector) {
            active.view.webContents.executeJavaScript(
              `window.__livestreamObserverEngine && window.__livestreamObserverEngine.startObservingTarget(${JSON.stringify(item)})`
            ).catch(() => {});
          }
        }
      }
    } else if (active.monitoredFields.size === 0) {
      this.reapplyMonitors(active);
    }

    const selectorsList = Array.from(active.monitoredFields.values());

    try {
      const detailed = await active.view.webContents.executeJavaScript(
        `window.__livestreamObserverEngine ? window.__livestreamObserverEngine.extractDetailedValues(${JSON.stringify(selectorsList)}) : null`
      );

      if (!detailed || !detailed.payload) {
        throw new Error('Observer engine returned invalid response from page context');
      }

      // Check if state has changed and send to local backend if verified
      if (active.matchId && detailed.payload && detailed.payload.runs !== null && detailed.payload.runs !== undefined && active.stateTracker && active.stateTracker.hasChanged(detailed.payload)) {
        const seq = active.stateTracker.getSequence();
        const event = formatScoreEvent({
          sourceId: this.config.defaultSourceId || 'desktop-browser-01',
          matchId: active.matchId,
          extractedFields: detailed.payload,
          sequenceNumber: seq
        });

        this.backendClient.sendEvent(event).then((sendResult) => {
          if (this.mainWindow && !this.mainWindow.isDestroyed()) {
            this.mainWindow.webContents.send('monitoring:data-event-generated', {
              event,
              sendResult
            });
          }
        }).catch(() => {});
      }

      return detailed;
    } catch (err) {
      return {
        payload: defaultNullPayload,
        debug: [],
        error: `Extraction failed: ${err.message}`
      };
    }
  }

  startMultiTabStreaming() {
    if (this.multiTabStreamTimer) clearInterval(this.multiTabStreamTimer);
    this.multiTabStreamTimer = setInterval(() => {
      this.extractAllOpenTabs().catch(() => {});
    }, 500);
  }

  startHubDiscoveryPolling() {
    if (this.hubDiscoveryTimer) clearInterval(this.hubDiscoveryTimer);
    this.hubDiscoveryTimer = setInterval(() => {
      for (const tabData of this.tabs.values()) {
        if (!tabData || !tabData.view || tabData.view.webContents.isDestroyed()) continue;
        const u = tabData.url || '';
        const isHub = u.includes('crex.com') && (u.endsWith('crex.com') || u.endsWith('crex.com/') || u.includes('/cricket-live-score'));
        const isDetail = u.includes('/cricket-live-score/') && !u.endsWith('/cricket-live-score') && !u.endsWith('/cricket-live-score/');
        if (isHub && !isDetail) {
          this.discoverAndOpenOngoingLiveMatches(tabData.view).catch(() => {});
        }
      }
    }, 4000);
  }


  parseCrexMatchInfo(title = '', url = '') {
    if (!title && !url) return null;
    let clean = (title || '').replace(/\s*-\s*CREX/i, '').trim();
    let series = '';
    let format = 'T20I';
    let venue = 'International Cricket Stadium';

    if (clean.includes('|')) {
      const parts = clean.split('|');
      clean = parts[0].trim();
      series = parts[1].trim();
    } else if (clean.includes(',')) {
      const parts = clean.split(',');
      clean = parts[0].trim();
      series = parts[1].trim();
    }

    if (/test/i.test(title) || /test/i.test(url)) format = 'TEST';
    else if (/odi|youth-odi/i.test(title) || /odi|youth-odi/i.test(url)) format = 'ODI';
    else if (/t20|wbbl|ipl|csa-pro-t20/i.test(title) || /t20|wbbl|ipl/i.test(url)) format = 'T20';

    let teamA = null;
    let runsA = null;
    let wicketsA = null;
    let oversA = '0.0';
    let teamB = null;
    let runsB = null;
    let wicketsB = null;
    let oversB = null;

    const vsParts = clean.split(/\s+vs\s+/i);
    if (vsParts.length === 2) {
      const partA = vsParts[0].trim();
      const partB = vsParts[1].trim();

      const mA = partA.match(/^([A-Za-z0-9\s&-]+?)\s+(\d+)[\/-](\d+)\s*\(([\d.]+)\)/i);
      if (mA) {
        teamA = mA[1].trim();
        runsA = parseInt(mA[2], 10);
        wicketsA = parseInt(mA[3], 10);
        oversA = mA[4].trim();
      } else {
        const simpleA = partA.match(/^([A-Za-z0-9\s&-]+?)(?:\s+\d+[\/-]\d+|\s+Live\s+Score|\s*$)/i);
        teamA = simpleA ? simpleA[1].trim() : partA;
      }

      const mB = partB.match(/^([A-Za-z0-9\s&-]+?)\s+(\d+)[\/-](\d+)\s*\(\(?([\d.]+)\)?\)/i);
      if (mB) {
        teamB = mB[1].trim();
        runsB = parseInt(mB[2], 10);
        wicketsB = parseInt(mB[3], 10);
        oversB = mB[4].trim();
      } else {
        const simpleB = partB.match(/^([A-Za-z0-9\s&-]+?)(?:\s+\d+(?:st|nd|rd|th)?-|\s+Live\s+Score|\s*$)/i);
        teamB = simpleB ? simpleB[1].trim() : partB;
      }
    }

    // Fallback team detection from URL slug
    if ((!teamA || !teamB) && url.includes('/cricket-live-score/')) {
      const slugMatch = url.match(/\/cricket-live-score\/([^?#/]+)/);
      if (slugMatch) {
        const slug = slugMatch[1];
        const sParts = slug.split('-vs-');
        if (sParts.length === 2) {
          if (!teamA) teamA = sParts[0].replace(/-/g, ' ').toUpperCase().trim();
          if (!teamB) {
            const rawB = sParts[1].split('-')[0] + ' ' + (sParts[1].split('-')[1] || '');
            teamB = rawB.toUpperCase().trim();
          }
        }
      }
    }

    return {
      teamA: teamA || 'Team A',
      teamB: teamB || 'Team B',
      matchName: (teamA && teamB) ? `${teamA} vs ${teamB}` : clean,
      runs: runsA !== null ? runsA : 0,
      wickets: wicketsA !== null ? wicketsA : 0,
      overs: oversA || '0.0',
      scoreA: (runsA !== null && wicketsA !== null) ? `${runsA}/${wicketsA}` : '0/0',
      scoreB: (runsB !== null && wicketsB !== null) ? `${runsB}/${wicketsB} (${oversB || '20.0'})` : null,
      series: series || 'Live Cricket Tournament',
      format,
      venue
    };
  }

  async discoverAndOpenOngoingLiveMatches(view) {
    if (!view || view.webContents.isDestroyed()) return [];
    try {
      const liveUrls = await view.webContents.executeJavaScript(`
        (function() {
          const urls = [];
          const seen = new Set();
          const links = Array.from(document.querySelectorAll('a[href*="/cricket-live-score/"]'));
          for (const a of links) {
            let href = a.href || '';
            if (!href || href.endsWith('/cricket-live-score') || href.endsWith('/cricket-live-score/')) {
              continue;
            }
            href = href.split('#')[0].split('?')[0];
            if (seen.has(href)) continue;

            const text = (a.innerText || a.textContent || '').replace(/\\s+/g, ' ').trim().toLowerCase();
            const html = a.innerHTML || '';

            // 1. Exclude finished matches
            if (text.includes(' won') || text.includes('match drawn') || text.includes('no result') || text.includes('match tied')) {
              continue;
            }
            // 2. Exclude scheduled / upcoming fixtures
            if (text.includes('tomorrow') || text.includes('starting in') || text.includes('upcoming') || text.includes('scheduled') || /today\\s+\\d+:\\d+\\s+(?:am|pm)/i.test(text)) {
              continue;
            }

            // 3. Must have live indicators
            const hasLiveBadge = /match-details--live|class="[^"]*(?:live-dot|live-tag|result\\s+live)[^"]*"/i.test(html) || Boolean(a.querySelector('.match-details--live, .live-dot, .live-tag, .result.live, .live'));
            const hasActiveScore = /\\d+-\\d+\\s+\\d+\\.\\d+|\\d+\\/\\d+\\s+\\d+\\.\\d+/.test(text);
            const hasLiveState = /\\bday\\s+\\d\\b|stumps|opt to bat|need \\d+ runs|crr:|in progress|innings break/i.test(text);

            if (hasLiveBadge || (hasActiveScore && hasLiveState)) {
              seen.add(href);
              urls.push(href);
            }
          }
          return urls;
        })()
      `);

      if (Array.isArray(liveUrls)) {
        console.log('[ViewManager] Discovered ongoing live matches on CREX:', liveUrls.length);

        // 1. Close tabs whose match is no longer live on CREX
        for (const [tabId, tabData] of this.tabs.entries()) {
          const tabUrl = tabData.url ? tabData.url.split('#')[0].split('?')[0] : '';
          const isMatchTab = tabUrl.includes('/cricket-live-score/') && !tabUrl.endsWith('/cricket-live-score');
          if (isMatchTab && !liveUrls.includes(tabUrl)) {
            console.log('[ViewManager] Match ended or removed from CREX live list, closing tab:', tabUrl);
            this.closeTab(tabId);
          }
        }

        // 2. Open newly discovered live matches
        for (const matchUrl of liveUrls) {
          const alreadyOpen = Array.from(this.tabs.values()).some(t => t.url && t.url.split('#')[0].split('?')[0] === matchUrl);
          if (!alreadyOpen) {
            console.log('[ViewManager] Opening ongoing live match in new tab:', matchUrl);
            this.createTab(matchUrl);
          }
        }

        // 3. Immediately sync active live matches to backend for zero-delay update on xy cricket & xy BET
        const activeList = [];
        for (const [tabId, tabData] of this.tabs.entries()) {
          if (!tabData || !tabData.matchId) continue;
          if (tabData.matchId.startsWith('match-cricket-2026-') || tabData.matchId.startsWith('match-mock-')) continue;

          const title = (tabData.view && !tabData.view.webContents.isDestroyed()) ? tabData.view.webContents.getTitle() : (tabData.title || '');
          const parsed = this.parseCrexMatchInfo(title, tabData.url);

          const lastState = tabData.stateTracker?.lastState || {};
          const runsVal = parsed?.runs ?? (lastState.runs || 0);
          const oversVal = parsed?.overs || lastState.overs || '0.0';
          let calculatedRR = 0;
          if (runsVal > 0 && oversVal && oversVal !== '0.0') {
            const parts = String(oversVal).split('.');
            const totalBalls = (parseInt(parts[0], 10) || 0) * 6 + (parseInt(parts[1], 10) || 0);
            if (totalBalls > 0) {
              calculatedRR = Math.round(((runsVal / totalBalls) * 6) * 100) / 100;
            }
          }
          const finalRR = lastState.run_rate || lastState.runRate || calculatedRR;
          const finalToss = lastState.toss || '';
          const finalSpecial = lastState.special_text || lastState.specialText || '';

          activeList.push({
            externalMatchId: tabData.matchId,
            matchName: parsed?.matchName || tabData.title || `Match ${tabData.matchId}`,
            teamA: parsed?.teamA || 'Team A',
            teamB: parsed?.teamB || 'Team B',
            battingTeam: parsed?.teamA || 'Team A',
            bowlingTeam: parsed?.teamB || 'Team B',
            runs: runsVal,
            wickets: parsed?.wickets ?? (lastState.wickets || 0),
            overs: oversVal,
            currentOvers: oversVal,
            runRate: finalRR,
            scoreA: `${runsVal}/${parsed?.wickets ?? (lastState.wickets || 0)}`,
            scoreB: parsed?.scoreB || null,
            seriesName: parsed?.series || 'Live Cricket Tournament',
            venue: parsed?.venue || 'International Cricket Stadium',
            format: parsed?.format || 'T20I',
            specialText: finalSpecial,
            ballEvent: finalSpecial,
            toss: finalToss,
            teamLogo: lastState.team_logo || lastState.teamLogo || '',
            matchStatus: 'LIVE'
          });
        }
        if (activeList.length > 0) {
          this.backendClient.syncLiveMatches(activeList).catch(() => {});
        }
      }
      return liveUrls;
    } catch (err) {
      console.warn('[ViewManager] Ongoing live match discovery error:', err.message);
      return [];
    }
  }

  async extractAllOpenTabs() {
    const tabEntries = Array.from(this.tabs.entries());
    const tasks = tabEntries.map(async ([tabId, tabData]) => {
      if (!tabData || !tabData.view || tabData.view.webContents.isDestroyed()) return null;
      // Only skip directory hub page itself from single score extraction (matches themselves have slugs)
      const urlStr = tabData.url || '';
      const isHubDirectory = (
        urlStr === 'https://crex.com' ||
        urlStr === 'https://crex.com/' ||
        urlStr.endsWith('/cricket-live-score') ||
        urlStr.endsWith('/cricket-live-score/') ||
        urlStr.endsWith('/cricket-live-score.html')
      );
      if (isHubDirectory) return null;
      if (!tabData.matchId) return null;
      if (tabData.matchId.startsWith('match-cricket-2026-') || tabData.matchId.startsWith('match-mock-')) return null;

      const targetMatchId = tabData.matchId;

      try {
        await this.ensureObserverInjected(tabData);
        if (tabData.monitoredFields.size === 0) {
          this.reapplyMonitors(tabData);
        }
        const selectorsList = Array.from(tabData.monitoredFields.values());
        const detailed = await tabData.view.webContents.executeJavaScript(
          `window.__livestreamObserverEngine ? window.__livestreamObserverEngine.extractDetailedValues(${JSON.stringify(selectorsList)}) : null`
        );

        const title = (tabData.view && !tabData.view.webContents.isDestroyed()) ? tabData.view.webContents.getTitle() : (tabData.title || '');
        const parsed = this.parseCrexMatchInfo(title, tabData.url);

        const payload = (detailed && detailed.payload) ? { ...detailed.payload } : {};

        // Merge title-parsed values
        if (parsed) {
          if (!payload.batting_team || payload.batting_team === 'Team A') payload.batting_team = parsed.teamA;
          if (!payload.bowling_team || payload.bowling_team === 'Team B') payload.bowling_team = parsed.teamB;
          if (payload.runs === null || payload.runs === undefined) payload.runs = parsed.runs;
          if (payload.wickets === null || payload.wickets === undefined) payload.wickets = parsed.wickets;
          if (!payload.overs || payload.overs === '0.0') payload.overs = parsed.overs;
          if (!payload.match_name) payload.match_name = parsed.matchName;
          if (parsed.scoreB) payload.scoreB = parsed.scoreB;
          if (parsed.series) payload.seriesName = parsed.series;
          if (parsed.format) payload.format = parsed.format;
          if (parsed.venue) payload.venue = parsed.venue;
        }

        if (payload.runs !== null && payload.runs !== undefined) {
          // If match outcome is completed, update match_status accordingly
          const resText = (payload.special_text || '').toLowerCase();
          if (resText.includes('won by') || resText.includes('won') || resText.includes('match drawn')) {
            payload.match_status = 'COMPLETED';
          } else if (!payload.match_status) {
            payload.match_status = 'LIVE';
          }

          if (tabData.stateTracker && tabData.stateTracker.hasChanged(payload)) {
            const seq = tabData.stateTracker.getSequence();
            const event = formatScoreEvent({
              sourceId: this.config.defaultSourceId || 'desktop-browser-01',
              matchId: targetMatchId,
              extractedFields: payload,
              sequenceNumber: seq
            });

            const sendResult = await this.backendClient.sendEvent(event);

            if (this.mainWindow && !this.mainWindow.isDestroyed()) {
              this.mainWindow.webContents.send('monitoring:data-event-generated', {
                event,
                sendResult
              });
            }
            return { tabId, matchId: targetMatchId, event, sendResult };
          }
        }
      } catch (err) {
        console.warn(`[ViewManager] Failed extracting tab ${tabId} (${targetMatchId}):`, err.message);
      }
      return null;
    });

    const results = await Promise.all(tasks);
    return results.filter(Boolean);
  }

  async extractAllNow() {
    const detailed = await this.extractDetailedNow();
    return detailed.payload;
  }

  notifyTabUpdated(tabData) {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('browser:tab-updated', {
        id: tabData.id,
        url: tabData.url,
        title: tabData.title,
        matchId: tabData.matchId,
        isLoading: tabData.isLoading
      });
    }
  }

  notifyNavState(tabData, error = null) {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      const history = tabData.view.webContents.navigationHistory;
      const canBack = history ? history.canGoBack() : tabData.view.webContents.canGoBack();
      const canForward = history ? history.canGoForward() : tabData.view.webContents.canGoForward();

      this.mainWindow.webContents.send('browser:nav-state', {
        canGoBack: canBack,
        canGoForward: canForward,
        url: tabData.view.webContents.getURL(),
        isLoading: tabData.isLoading,
        error
      });
    }
  }
}

module.exports = ViewManager;
