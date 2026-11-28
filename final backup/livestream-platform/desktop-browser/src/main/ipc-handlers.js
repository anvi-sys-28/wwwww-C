const { ipcMain } = require('electron');
const { formatScoreEvent } = require('../monitoring/processor/event-formatter');

function setupIpcHandlers(viewManager, backendClient, config) {
  ipcMain.on('browser:navigate', (e, url) => {
    const active = viewManager.getActiveTab();
    if (active && url) {
      let finalUrl = url.trim();
      if (!/^https?:\/\//i.test(finalUrl)) {
        finalUrl = 'http://' + finalUrl;
      }
      active.view.webContents.loadURL(finalUrl).catch(err => {
        console.warn(`[Navigation] Failed to load ${finalUrl}: ${err.message}`);
      });
    }
  });

  ipcMain.on('browser:go-back', () => {
    const active = viewManager.getActiveTab();
    if (active && active.view.webContents.canGoBack()) {
      active.view.webContents.goBack();
    }
  });

  ipcMain.on('browser:go-forward', () => {
    const active = viewManager.getActiveTab();
    if (active && active.view.webContents.canGoForward()) {
      active.view.webContents.goForward();
    }
  });

  ipcMain.on('browser:reload', () => {
    const active = viewManager.getActiveTab();
    if (active) {
      active.view.webContents.reload();
    }
  });

  ipcMain.handle('browser:create-tab', (e, url) => {
    return viewManager.createTab(url || config.defaultUrl);
  });

  ipcMain.handle('browser:get-tabs', () => {
    return Array.from(viewManager.tabs.values()).map(t => ({
      id: t.id,
      url: t.url,
      title: t.title,
      isLoading: t.isLoading
    }));
  });

  ipcMain.on('browser:switch-tab', (e, tabId) => {
    viewManager.switchTab(tabId);
  });

  ipcMain.on('browser:close-tab', (e, tabId) => {
    viewManager.closeTab(tabId);
  });

  ipcMain.on('browser:toggle-dev-panel', (e, { isOpen, width }) => {
    viewManager.setDevPanelState(isOpen, width);
  });

  ipcMain.on('monitoring:start-picker', (e, targetField = null) => {
    viewManager.startElementPicker(targetField);
  });

  ipcMain.handle('monitoring:get-field-mapping', () => {
    return viewManager.getFieldMappings();
  });

  ipcMain.handle('monitoring:set-field-mapping', (e, mappings) => {
    return viewManager.setFieldMappings(mappings);
  });

  ipcMain.handle('monitoring:test-selector', (e, selector) => {
    return viewManager.testSelector(selector);
  });

  ipcMain.handle('monitoring:extract-detailed', async (e, customList) => {
    return viewManager.extractDetailedNow(customList);
  });

  ipcMain.handle('monitoring:add-dom-monitor', (e, monitorConfig) => {
    return viewManager.addDomMonitor(monitorConfig);
  });

  ipcMain.on('monitoring:remove-dom-monitor', (e, selector) => {
    viewManager.removeDomMonitor(selector);
  });

  ipcMain.on('monitoring:pause-dom-monitor', (e, { selector, paused }) => {
    viewManager.pauseDomMonitor(selector, paused);
  });

  ipcMain.handle('monitoring:extract-all', async () => {
    return viewManager.extractAllNow();
  });

  ipcMain.on('monitoring:set-domain-allowlist', (e, allowlist) => {
    const active = viewManager.getActiveTab();
    if (active && active.cdpMonitor) {
      active.cdpMonitor.setDomainAllowlist(allowlist);
    }
  });

  ipcMain.handle('events:send-manual', async (e, eventData) => {
    const activeTab = viewManager.getActiveTab();
    const targetMatchId = eventData.matchId || activeTab?.matchId;
    if (!targetMatchId || targetMatchId.startsWith('match-cricket-2026-')) {
      return { success: false, reason: 'No valid cricket match ID active' };
    }
    const event = formatScoreEvent({
      sourceId: config.defaultSourceId || 'desktop-browser-manual',
      matchId: targetMatchId,
      extractedFields: eventData.data || eventData,
      sequenceNumber: Date.now() % 100000
    });
    return backendClient.sendEvent(event);
  });

  ipcMain.handle('config:load', () => {
    return config;
  });

  ipcMain.handle('config:save', (e, newConfig) => {
    Object.assign(config, newConfig);
    return { success: true };
  });

  ipcMain.handle('backend:get-status', () => {
    return backendClient && backendClient.isConnected ? 'connected' : 'connecting';
  });
}

module.exports = { setupIpcHandlers };
