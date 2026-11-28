const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Navigation
  navigate: (url) => ipcRenderer.send('browser:navigate', url),
  goBack: () => ipcRenderer.send('browser:go-back'),
  goForward: () => ipcRenderer.send('browser:go-forward'),
  reload: () => ipcRenderer.send('browser:reload'),

  // Tabs
  createTab: (url) => ipcRenderer.invoke('browser:create-tab', url),
  getTabs: () => ipcRenderer.invoke('browser:get-tabs'),
  switchTab: (tabId) => ipcRenderer.send('browser:switch-tab', tabId),
  closeTab: (tabId) => ipcRenderer.send('browser:close-tab', tabId),

  // Element Picker
  startElementPicker: (targetField) => ipcRenderer.send('monitoring:start-picker', targetField),

  // DOM Monitoring & Extractor
  addDomMonitor: (config) => ipcRenderer.invoke('monitoring:add-dom-monitor', config),
  removeDomMonitor: (selector) => ipcRenderer.send('monitoring:remove-dom-monitor', selector),
  togglePauseDomMonitor: (selector, paused) => ipcRenderer.send('monitoring:pause-dom-monitor', { selector, paused }),
  triggerExtractAll: () => ipcRenderer.invoke('monitoring:extract-all'),
  triggerExtractDetailed: (customList) => ipcRenderer.invoke('monitoring:extract-detailed', customList),
  getFieldMappings: () => ipcRenderer.invoke('monitoring:get-field-mapping'),
  setFieldMappings: (mappings) => ipcRenderer.invoke('monitoring:set-field-mapping', mappings),
  testSelector: (selector) => ipcRenderer.invoke('monitoring:test-selector', selector),

  // Network Monitoring
  clearNetworkLogs: () => ipcRenderer.send('monitoring:clear-network-logs'),
  updateDomainAllowlist: (allowlist) => ipcRenderer.send('monitoring:set-domain-allowlist', allowlist),

  // Developer Panel & View Layout
  toggleDevPanel: (isOpen, width) => ipcRenderer.send('browser:toggle-dev-panel', { isOpen, width }),

  // Configuration & Sync
  saveConfiguration: (config) => ipcRenderer.invoke('config:save', config),
  loadConfiguration: () => ipcRenderer.invoke('config:load'),
  sendManualEvent: (eventData) => ipcRenderer.invoke('events:send-manual', eventData),

  // Event Listeners from Main Process to UI
  onTabUpdated: (cb) => {
    const sub = (e, data) => cb(data);
    ipcRenderer.on('browser:tab-updated', sub);
    return () => ipcRenderer.removeListener('browser:tab-updated', sub);
  },
  onNavigationState: (cb) => {
    const sub = (e, data) => cb(data);
    ipcRenderer.on('browser:nav-state', sub);
    return () => ipcRenderer.removeListener('browser:nav-state', sub);
  },
  onElementPicked: (cb) => {
    const sub = (e, data) => cb(data);
    ipcRenderer.on('monitoring:element-picked', sub);
    return () => ipcRenderer.removeListener('monitoring:element-picked', sub);
  },
  onDomMutation: (cb) => {
    const sub = (e, data) => cb(data);
    ipcRenderer.on('monitoring:dom-mutation', sub);
    return () => ipcRenderer.removeListener('monitoring:dom-mutation', sub);
  },
  onNetworkEvent: (cb) => {
    const sub = (e, data) => cb(data);
    ipcRenderer.on('monitoring:network-event', sub);
    return () => ipcRenderer.removeListener('monitoring:network-event', sub);
  },
  onDataEventGenerated: (cb) => {
    const sub = (e, data) => cb(data);
    ipcRenderer.on('monitoring:data-event-generated', sub);
    return () => ipcRenderer.removeListener('monitoring:data-event-generated', sub);
  },
  onBackendStatus: (cb) => {
    const sub = (e, status) => cb(status);
    ipcRenderer.on('backend:status', sub);
    return () => ipcRenderer.removeListener('backend:status', sub);
  },
  getBackendStatus: () => ipcRenderer.invoke('backend:get-status')
});
