// Desktop Browser UI Renderer Application

const STANDARDIZED_FIELDS = [
  { fieldName: 'match_name', label: 'Match Name', selector: '#match-title', dataType: 'string', description: 'Match Title or Heading' },
  { fieldName: 'batting_team', label: 'Batting Team', selector: '#batting-team', dataType: 'string', description: 'Name of team batting' },
  { fieldName: 'bowling_team', label: 'Bowling Team', selector: '#bowling-team', dataType: 'string', description: 'Name of team bowling' },
  { fieldName: 'runs', label: 'Runs', selector: '#score-runs', dataType: 'number', description: 'Total runs scored' },
  { fieldName: 'wickets', label: 'Wickets', selector: '#score-wickets', dataType: 'number', description: 'Wickets lost' },
  { fieldName: 'overs', label: 'Overs', selector: '#score-overs', dataType: 'string', description: 'Current overs bowled' },
  { fieldName: 'run_rate', label: 'Run Rate', selector: '#run-rate', dataType: 'float', description: 'Current run rate' },
  { fieldName: 'match_status', label: 'Match Status', selector: '#match-status', dataType: 'string', description: 'Live / completed / delayed' },
  { fieldName: 'special_text', label: 'Special Text', selector: '.result-box, .team-result, #special-text', dataType: 'string', description: 'Central special status or ball indicator (e.g. Innings Break, 1, 4, W)' }
];

const state = {
  tabs: [],
  activeTabId: null,
  devPanelOpen: true,
  devPanelWidth: 480,
  activePanelTab: 'extractor', // Default to Extractor tab for easy testing
  domMonitors: new Map(), // selector -> { fieldName, selector, dataType, lastValue, lastUpdated, paused }
  extractorMappings: [...STANDARDIZED_FIELDS], // fieldName -> selector config
  lastExtractedPayload: null,
  activePickFieldTarget: null,
  networkLogs: [],
  eventsStream: []
};

// Navigation Elements
const addressBar = document.getElementById('address-bar');
const addressForm = document.getElementById('address-form');
const btnBack = document.getElementById('btn-back');
const btnForward = document.getElementById('btn-forward');
const btnReload = document.getElementById('btn-reload');
const loadingSpinner = document.getElementById('loading-spinner');
const tabsList = document.getElementById('tabs-list');
const btnNewTab = document.getElementById('btn-new-tab');
const btnToggleDevPanel = document.getElementById('btn-toggle-devpanel');
const devPanel = document.getElementById('dev-panel');
const btnElementPicker = document.getElementById('btn-element-picker');
const backendStatusPill = document.getElementById('backend-status-pill');
const backendStatusText = document.getElementById('backend-status-text');

// Panel Tabs
const panelTabs = document.querySelectorAll('.panel-tab');
const domTargetsList = document.getElementById('dom-targets-list');
const domMonitorsCount = document.getElementById('dom-monitors-count');
const networkLogsBody = document.getElementById('network-logs-body');
const networkCount = document.getElementById('network-count');
const eventsStreamList = document.getElementById('events-stream-list');
const eventsCount = document.getElementById('events-count');
const btnClearNetwork = document.getElementById('btn-clear-network');
const netSearch = document.getElementById('net-search');

// Extractor Elements
const btnTestExtract = document.getElementById('btn-test-extract');
const btnLoadDefaults = document.getElementById('btn-load-defaults');
const btnSendExtracted = document.getElementById('btn-send-extracted');
const extractorMappingRows = document.getElementById('extractor-mapping-rows');
const extractorDebugBody = document.getElementById('extractor-debug-body');
const extractorMatchBadge = document.getElementById('extractor-match-badge');
const extractedPreview = document.getElementById('extracted-preview-json');

// Picked Element Modal Elements
const modalFieldAssign = document.getElementById('modal-field-assign');
const btnCloseAssignModal = document.getElementById('btn-close-assign-modal');
const btnCancelAssign = document.getElementById('btn-cancel-assign');
const btnConfirmAssign = document.getElementById('btn-confirm-assign');
const pickedElementTextPreview = document.getElementById('picked-element-text-preview');
const pickedElementSelector = document.getElementById('picked-element-selector');
const btnTestPickedSelector = document.getElementById('btn-test-picked-selector');
const pickedSelectorStatus = document.getElementById('picked-selector-status');
const pickedTargetField = document.getElementById('picked-target-field');

// Custom Selector Add Box (Tab 1)
const btnAddSelectorModal = document.getElementById('btn-add-selector-modal');
const addSelectorBox = document.getElementById('add-selector-box');
const customFieldName = document.getElementById('custom-field-name');
const customDataType = document.getElementById('custom-data-type');
const customSelector = document.getElementById('custom-selector');
const btnSaveCustomSelector = document.getElementById('btn-save-custom-selector');
const btnCancelCustomSelector = document.getElementById('btn-cancel-custom-selector');

// Navigation Controls
addressForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const url = addressBar.value.trim();
  if (url && window.electronAPI) {
    window.electronAPI.navigate(url);
  }
});

btnBack.addEventListener('click', () => window.electronAPI && window.electronAPI.goBack());
btnForward.addEventListener('click', () => window.electronAPI && window.electronAPI.goForward());
btnReload.addEventListener('click', () => window.electronAPI && window.electronAPI.reload());
btnNewTab.addEventListener('click', () => window.electronAPI && window.electronAPI.createTab());

btnToggleDevPanel.addEventListener('click', () => {
  state.devPanelOpen = !state.devPanelOpen;
  btnToggleDevPanel.classList.toggle('active', state.devPanelOpen);
  devPanel.style.display = state.devPanelOpen ? 'flex' : 'none';
  if (window.electronAPI) {
    window.electronAPI.toggleDevPanel(state.devPanelOpen, state.devPanelWidth);
  }
});

// Quick Live Matches button
const btnQuickLive = document.getElementById('btn-quick-crex-live');
if (btnQuickLive) {
  btnQuickLive.addEventListener('click', () => {
    if (window.electronAPI) {
      window.electronAPI.navigate('https://crex.com/cricket-live-score');
    }
  });
}

// Top bar Element Picker button
btnElementPicker.addEventListener('click', () => {
  state.activePickFieldTarget = null;
  if (window.electronAPI) {
    window.electronAPI.startElementPicker();
  }
});

// Panel Tab Switching
panelTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    panelTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const target = tab.dataset.tab;
    state.activePanelTab = target;

    document.querySelectorAll('.panel-content').forEach(c => c.classList.remove('active'));
    const content = document.getElementById(`tab-${target}`);
    if (content) content.classList.add('active');
  });
});

// -------------------------------------------------------------
// EXTRACTOR MAPPING & EXTRACTION LOGIC
// -------------------------------------------------------------

function renderExtractorMappings() {
  if (!extractorMappingRows) return;
  extractorMappingRows.innerHTML = '';

  state.extractorMappings.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'mapping-item-row';
    row.id = `row-mapping-${item.fieldName}`;

    row.innerHTML = `
      <div class="field-tag">
        <span>${item.fieldName}</span>
        <span class="field-type-pill">${item.dataType}</span>
      </div>
      <input
        type="text"
        class="input-selector-box"
        id="input-selector-${item.fieldName}"
        value="${item.selector || ''}"
        placeholder="CSS selector e.g. #score-${item.fieldName}"
      />
      <button class="btn-mini-action btn-mini-pick" data-field="${item.fieldName}" title="Pick element on page for ${item.fieldName}">
        🎯 Pick
      </button>
      <button class="btn-mini-action btn-mini-test" data-field="${item.fieldName}" title="Test selector against current page">
        ⚡ Test
      </button>
    `;

    // On selector input change
    const input = row.querySelector('.input-selector-box');
    input.addEventListener('change', () => {
      item.selector = input.value.trim();
      syncMappingsToBackend();
    });

    // Pick button for this specific field
    row.querySelector('.btn-mini-pick').addEventListener('click', () => {
      state.activePickFieldTarget = item.fieldName;
      if (window.electronAPI) {
        window.electronAPI.startElementPicker(item.fieldName);
      }
    });

    // Test button
    row.querySelector('.btn-mini-test').addEventListener('click', async () => {
      const currentSel = input.value.trim();
      if (!currentSel) {
        alert('Please enter a selector to test.');
        return;
      }
      if (window.electronAPI) {
        const res = await window.electronAPI.testSelector(currentSel);
        if (res.matched) {
          alert(`✅ Matched ${res.matchCount} element(s)!\nExtracted Text: "${res.previewText}"`);
        } else {
          alert(`❌ ${res.error || 'No element matched'}`);
        }
      }
    });

    extractorMappingRows.appendChild(row);
  });
}

async function syncMappingsToBackend() {
  if (window.electronAPI) {
    await window.electronAPI.setFieldMappings(state.extractorMappings);
  }
}

async function runExtractNow() {
  // 1. Gather all inputs from UI
  state.extractorMappings.forEach(item => {
    const input = document.getElementById(`input-selector-${item.fieldName}`);
    if (input) {
      item.selector = input.value.trim();
    }
  });

  if (!window.electronAPI) return;

  btnTestExtract.disabled = true;
  btnTestExtract.innerText = 'Extracting...';

  try {
    const detailed = await window.electronAPI.triggerExtractDetailed(state.extractorMappings);
    state.lastExtractedPayload = detailed.payload;

    // Display standardized JSON payload
    extractedPreview.innerText = JSON.stringify(detailed.payload, null, 2);

    // Render debug breakdown table
    renderExtractorDebugTable(detailed.debug || []);

    // Count matched fields
    const matchedCount = (detailed.debug || []).filter(d => d.matched).length;
    const totalCount = state.extractorMappings.length;
    extractorMatchBadge.innerText = `${matchedCount}/${totalCount} matched`;
    extractorMatchBadge.className = matchedCount === totalCount ? 'badge-success' : 'badge-neutral';

    // Also update Tab 1 DOM target values
    if (detailed.debug) {
      detailed.debug.forEach(d => {
        if (d.selector && state.domMonitors.has(d.selector)) {
          const item = state.domMonitors.get(d.selector);
          item.lastValue = d.rawValue;
          item.lastUpdated = new Date().toLocaleTimeString();
        }
      });
      renderDomTargetsList();
    }
  } catch (err) {
    extractedPreview.innerText = `// Extraction error: ${err.message}`;
  } finally {
    btnTestExtract.disabled = false;
    btnTestExtract.innerText = 'Extract Now';
  }
}

function renderExtractorDebugTable(debugList) {
  if (!extractorDebugBody) return;
  extractorDebugBody.innerHTML = '';

  if (!debugList || debugList.length === 0) {
    extractorDebugBody.innerHTML = '<tr><td colspan="6" class="empty-cell">No debug output returned</td></tr>';
    return;
  }

  debugList.forEach(d => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${d.fieldName}</strong></td>
      <td><code>${d.selector || '<none>'}</code></td>
      <td>
        <span class="${d.matched ? 'badge-match-yes' : 'badge-match-no'}">
          ${d.matched ? 'YES' : 'NO'}
        </span>
      </td>
      <td>${d.matchCount || 0}</td>
      <td><span class="extracted-val-text">${d.parsedValue !== null && d.parsedValue !== undefined ? d.parsedValue : '<null>'}</span></td>
      <td>
        ${d.error ? `<span class="debug-err-text">${d.error}</span>` : '<span style="color:#10b981">OK (Resolved)</span>'}
      </td>
    `;
    extractorDebugBody.appendChild(tr);
  });
}

// Extractor Buttons
btnTestExtract.addEventListener('click', runExtractNow);

btnLoadDefaults.addEventListener('click', async () => {
  state.extractorMappings = STANDARDIZED_FIELDS.map(f => ({ ...f }));
  renderExtractorMappings();
  await syncMappingsToBackend();
  await runExtractNow();
});

btnSendExtracted.addEventListener('click', async () => {
  if (!state.lastExtractedPayload) {
    await runExtractNow();
  }
  if (state.lastExtractedPayload && window.electronAPI) {
    const activeTab = state.tabs.find(t => t.id === state.activeTabId);
    const targetMatchId = (streamTargetMatchId && streamTargetMatchId.value.trim()) || activeTab?.matchId;
    if (!targetMatchId || targetMatchId.startsWith('match-cricket-2026-')) {
      alert('Please select or open an active live match tab first.');
      return;
    }
    const res = await window.electronAPI.sendManualEvent({
      matchId: targetMatchId,
      data: state.lastExtractedPayload
    });
    alert('Extracted payload dispatched to local backend!\nMatch ID: ' + targetMatchId + '\nResponse: ' + JSON.stringify(res));
  }
});

// -------------------------------------------------------------
// CONTINUOUS STREAM TO XY CRICKET (POLLING + MUTATIONS)
// -------------------------------------------------------------

const streamAutoToggle = document.getElementById('stream-auto-toggle');
const streamStatusPill = document.getElementById('stream-status-pill');
const streamTargetMatchId = document.getElementById('stream-target-match-id');

let lastStreamedState = null;
let streamIntervalTimer = null;

function hasStreamStateChanged(newState) {
  if (!newState) return false;
  if (!lastStreamedState) return true;
  const critical = ['runs', 'wickets', 'overs', 'run_rate', 'match_status', 'batting_team', 'bowling_team'];
  for (const k of critical) {
    if (newState[k] !== undefined && String(newState[k]) !== String(lastStreamedState[k])) {
      return true;
    }
  }
  return false;
}

async function performContinuousStreamTick() {
  if (!streamAutoToggle || !streamAutoToggle.checked || !window.electronAPI) return;

  try {
    const detailed = await window.electronAPI.triggerExtractDetailed(state.extractorMappings);
    const payload = detailed.payload;

    if (hasStreamStateChanged(payload)) {
      lastStreamedState = { ...payload };
      state.lastExtractedPayload = payload;

      // Update Extractor live preview
      extractedPreview.innerText = JSON.stringify(payload, null, 2);

      // Dispatch event to backend
      const activeTab = state.tabs.find(t => t.id === state.activeTabId);
      const targetMatchId = (streamTargetMatchId && streamTargetMatchId.value.trim()) || activeTab?.matchId;
      if (targetMatchId && !targetMatchId.startsWith('match-cricket-2026-')) {
        await window.electronAPI.sendManualEvent({
          matchId: targetMatchId,
          data: payload
        });
      }

      // Update debug table if visible
      if (state.activePanelTab === 'extractor') {
        renderExtractorDebugTable(detailed.debug || []);
        const matchedCount = (detailed.debug || []).filter(d => d.matched).length;
        extractorMatchBadge.innerText = `${matchedCount}/${state.extractorMappings.length} matched`;
        extractorMatchBadge.className = matchedCount === state.extractorMappings.length ? 'badge-success' : 'badge-neutral';
      }
    }
  } catch (err) {
    // Silent tick fail
  }
}

function startContinuousStream() {
  if (streamIntervalTimer) clearInterval(streamIntervalTimer);
  streamIntervalTimer = setInterval(performContinuousStreamTick, 2000);
  if (streamStatusPill) {
    streamStatusPill.className = 'stream-pill live';
    streamStatusPill.innerText = '● STREAMING ACTIVE (2s)';
  }
}

function stopContinuousStream() {
  if (streamIntervalTimer) {
    clearInterval(streamIntervalTimer);
    streamIntervalTimer = null;
  }
  if (streamStatusPill) {
    streamStatusPill.className = 'stream-pill paused';
    streamStatusPill.innerText = '⏸ STREAM PAUSED';
  }
}

if (streamAutoToggle) {
  streamAutoToggle.addEventListener('change', () => {
    if (streamAutoToggle.checked) {
      startContinuousStream();
    } else {
      stopContinuousStream();
    }
  });
}

// -------------------------------------------------------------
// PICK ELEMENT FIELD ASSIGNMENT MODAL
// -------------------------------------------------------------

function showAssignModal(pickedData) {
  modalFieldAssign.classList.remove('hidden');
  pickedElementTextPreview.innerText = pickedData.text || '<empty element text>';
  pickedElementSelector.value = pickedData.selector || '';
  pickedSelectorStatus.innerText = '';

  // If a specific field was targeted when clicking "Pick", select it
  const target = pickedData.targetField || state.activePickFieldTarget;
  if (target && pickedTargetField.querySelector(`option[value="${target}"]`)) {
    pickedTargetField.value = target;
  }
}

function hideAssignModal() {
  modalFieldAssign.classList.add('hidden');
  state.activePickFieldTarget = null;
}

btnCloseAssignModal.addEventListener('click', hideAssignModal);
btnCancelAssign.addEventListener('click', hideAssignModal);

btnTestPickedSelector.addEventListener('click', async () => {
  const sel = pickedElementSelector.value.trim();
  if (!sel) return;
  if (window.electronAPI) {
    const res = await window.electronAPI.testSelector(sel);
    if (res.matched) {
      pickedSelectorStatus.innerHTML = `<span style="color:#10b981">✓ Matched ${res.matchCount} element(s): "${res.previewText}"</span>`;
    } else {
      pickedSelectorStatus.innerHTML = `<span style="color:#f43f5e">✕ ${res.error || '0 elements matched'}</span>`;
    }
  }
});

btnConfirmAssign.addEventListener('click', async () => {
  const chosenField = pickedTargetField.value;
  const chosenSelector = pickedElementSelector.value.trim();

  if (!chosenSelector) {
    alert('Please provide a valid CSS selector.');
    return;
  }

  // Update in extractor mappings
  const mappingItem = state.extractorMappings.find(m => m.fieldName === chosenField);
  if (mappingItem) {
    mappingItem.selector = chosenSelector;
  } else {
    state.extractorMappings.push({
      fieldName: chosenField,
      selector: chosenSelector,
      dataType: 'string'
    });
  }

  // Also register in DOM monitors list
  registerDomTarget({
    fieldName: chosenField,
    selector: chosenSelector,
    dataType: mappingItem?.dataType || 'string',
    lastValue: pickedElementTextPreview.innerText
  });

  renderExtractorMappings();
  hideAssignModal();

  // Switch to Extractor tab
  document.querySelector('.panel-tab[data-tab="extractor"]').click();

  // Sync and extract immediately
  await syncMappingsToBackend();
  await runExtractNow();
});

// -------------------------------------------------------------
// DOM TARGETS (TAB 1) LOGIC
// -------------------------------------------------------------

btnAddSelectorModal.addEventListener('click', () => {
  addSelectorBox.classList.toggle('hidden');
  customSelector.focus();
});

btnCancelCustomSelector.addEventListener('click', () => {
  addSelectorBox.classList.add('hidden');
});

btnSaveCustomSelector.addEventListener('click', () => {
  const fieldName = customFieldName.value.trim();
  const selector = customSelector.value.trim();
  const dataType = customDataType.value;

  if (!fieldName || !selector) return;

  const config = { fieldName, selector, dataType, detectionMode: 'characterData' };
  registerDomTarget(config);
  if (window.electronAPI) {
    window.electronAPI.addDomMonitor(config);
  }

  // If standard field, update extractor mapping as well
  const ext = state.extractorMappings.find(m => m.fieldName === fieldName);
  if (ext) {
    ext.selector = selector;
    renderExtractorMappings();
  }

  customFieldName.value = '';
  customSelector.value = '';
  addSelectorBox.classList.add('hidden');
});

function registerDomTarget(config) {
  state.domMonitors.set(config.selector, {
    ...config,
    lastValue: config.lastValue || '...',
    lastUpdated: new Date().toLocaleTimeString(),
    paused: false
  });
  renderDomTargetsList();
}

function renderDomTargetsList() {
  if (!domTargetsList) return;
  domMonitorsCount.innerText = state.domMonitors.size;
  domTargetsList.innerHTML = '';

  for (const [selector, item] of state.domMonitors.entries()) {
    const card = document.createElement('div');
    card.id = `monitor-${selector.replace(/[^a-zA-Z0-9]/g, '_')}`;
    card.className = 'monitor-card';

    card.innerHTML = `
      <div class="card-top">
        <span class="field-badge">${item.fieldName}</span>
        <div class="card-actions">
          <button class="btn-mini btn-pause">${item.paused ? '▶ Resume' : '⏸ Pause'}</button>
          <button class="btn-mini btn-remove">✕</button>
        </div>
      </div>
      <div class="selector-tag">${item.selector}</div>
      <div class="card-bottom">
        <span class="live-val">${item.lastValue !== null && item.lastValue !== undefined ? item.lastValue : '<empty>'}</span>
        <span class="time-tag">${item.lastUpdated || ''}</span>
      </div>
    `;

    card.querySelector('.btn-pause').addEventListener('click', () => {
      item.paused = !item.paused;
      if (window.electronAPI) {
        window.electronAPI.togglePauseDomMonitor(selector, item.paused);
      }
      renderDomTargetsList();
    });

    card.querySelector('.btn-remove').addEventListener('click', () => {
      state.domMonitors.delete(selector);
      if (window.electronAPI) {
        window.electronAPI.removeDomMonitor(selector);
      }
      renderDomTargetsList();
    });

    domTargetsList.appendChild(card);
  }
}

// -------------------------------------------------------------
// NETWORK INSPECTOR (TAB 2) LOGIC
// -------------------------------------------------------------

btnClearNetwork.addEventListener('click', () => {
  state.networkLogs = [];
  networkLogsBody.innerHTML = '';
  networkCount.innerText = '0';
  if (window.electronAPI) window.electronAPI.clearNetworkLogs();
});

netSearch.addEventListener('input', () => {
  renderNetworkLogs();
});

function renderNetworkLogs() {
  const query = netSearch.value.toLowerCase().trim();
  networkLogsBody.innerHTML = '';

  const filtered = state.networkLogs.filter(log => {
    if (!query) return true;
    return (log.url && log.url.toLowerCase().includes(query)) ||
           (log.method && log.method.toLowerCase().includes(query)) ||
           (log.resourceType && log.resourceType.toLowerCase().includes(query));
  });

  networkCount.innerText = filtered.length;

  filtered.slice(-100).reverse().forEach(log => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><span class="method-tag ${log.method}">${log.method}</span></td>
      <td><span class="status-code ${log.status < 400 ? 'ok' : 'err'}">${log.status || '-'}</span></td>
      <td class="url-cell" title="${log.url}">${log.url}</td>
      <td>${log.resourceType || '-'}</td>
      <td class="time-cell">${new Date(log.timestamp).toLocaleTimeString()}</td>
    `;
    networkLogsBody.appendChild(tr);
  });
}

// -------------------------------------------------------------
// TABS & ELECTRON IPC SUBSCRIPTIONS
// -------------------------------------------------------------

function renderTabs() {
  tabsList.innerHTML = '';
  state.tabs.forEach(t => {
    const tabEl = document.createElement('div');
    tabEl.className = `tab-item ${t.id === state.activeTabId ? 'active' : ''}`;
    const badge = t.matchId ? `<span style="font-size:10px; background:#0284c7; color:#fff; border-radius:3px; padding:1px 4px; margin-right:4px;">${t.matchId.replace('match-cricket-2026-00', 'M#')}</span>` : '';
    tabEl.innerHTML = `
      ${badge}
      <span class="tab-title">${t.title || 'Live Match'}</span>
      <span class="tab-close">✕</span>
    `;

    tabEl.addEventListener('click', (e) => {
      if (!e.target.classList.contains('tab-close')) {
        state.activeTabId = t.id;
        if (t.matchId && streamTargetMatchId) {
          streamTargetMatchId.value = t.matchId;
        }
        renderTabs();
        if (window.electronAPI) window.electronAPI.switchTab(t.id);
      }
    });

    tabEl.querySelector('.tab-close').addEventListener('click', (e) => {
      e.stopPropagation();
      state.tabs = state.tabs.filter(item => item.id !== t.id);
      renderTabs();
      if (window.electronAPI) window.electronAPI.closeTab(t.id);
    });

    tabsList.appendChild(tabEl);
  });
}

if (window.electronAPI) {
  // Tab Updated
  window.electronAPI.onTabUpdated((tabData) => {
    const existing = state.tabs.find(t => t.id === tabData.id);
    if (existing) {
      Object.assign(existing, tabData);
    } else {
      state.tabs.push(tabData);
      state.activeTabId = tabData.id;
    }
    renderTabs();

    if (tabData.id === state.activeTabId) {
      addressBar.value = tabData.url || '';
      if (tabData.matchId && streamTargetMatchId) {
        streamTargetMatchId.value = tabData.matchId;
      }
      loadingSpinner.style.display = tabData.isLoading ? 'block' : 'none';
      if (!tabData.isLoading) {
        // Re-run extraction automatically once page finishes loading
        setTimeout(() => {
          runExtractNow();
        }, 300);
      }
    }
  });

  // Navigation State
  window.electronAPI.onNavigationState(({ canGoBack, canGoForward, error }) => {
    btnBack.disabled = !canGoBack;
    btnForward.disabled = !canGoForward;
  });

  // Element Picked by User
  window.electronAPI.onElementPicked((data) => {
    showAssignModal(data);
  });

  // Real-time DOM Mutation from Active View
  window.electronAPI.onDomMutation((data) => {
    const monitor = state.domMonitors.get(data.selector);
    if (monitor) {
      monitor.lastValue = data.newValue;
      monitor.lastUpdated = new Date().toLocaleTimeString();

      const card = document.getElementById(`monitor-${data.selector.replace(/[^a-zA-Z0-9]/g, '_')}`);
      if (card) {
        const valEl = card.querySelector('.live-val');
        const timeEl = card.querySelector('.time-tag');
        if (valEl) valEl.innerText = data.newValue !== null && data.newValue !== undefined ? data.newValue : '<empty>';
        if (timeEl) timeEl.innerText = monitor.lastUpdated;

        card.classList.add('flash');
        setTimeout(() => card.classList.remove('flash'), 400);
      }
    }

    // Also auto-refresh Extractor view if currently viewing Extractor
    if (state.activePanelTab === 'extractor') {
      runExtractNow();
    }
  });

  // Network Event from CDP
  window.electronAPI.onNetworkEvent((netEvent) => {
    state.networkLogs.push(netEvent);
    if (state.networkLogs.length > 200) state.networkLogs.shift();
    renderNetworkLogs();
  });

  // Data Event Generated & Dispatched to Backend
  window.electronAPI.onDataEventGenerated(({ event, sendResult }) => {
    state.eventsStream.unshift(event);
    if (state.eventsStream.length > 50) state.eventsStream.pop();

    eventsCount.innerText = state.eventsStream.length;
    extractedPreview.innerText = JSON.stringify(event.data, null, 2);

    const bubble = document.createElement('div');
    bubble.className = 'event-bubble';
    bubble.innerHTML = `
      <div class="bubble-head">
        <span class="event-type-badge">${event.eventType}</span>
        <span class="subtext">#${event.sequenceNumber} • ${new Date(event.timestamp).toLocaleTimeString()}</span>
      </div>
      <div class="bubble-payload">${JSON.stringify(event.data, null, 2)}</div>
    `;

    eventsStreamList.insertBefore(bubble, eventsStreamList.firstChild);
  });

  // Backend Connection Status
  window.electronAPI.onBackendStatus((status) => {
    if (status === 'connected') {
      backendStatusPill.className = 'status-pill online';
      backendStatusText.innerText = 'Backend: Online';
    } else {
      backendStatusPill.className = 'status-pill offline';
      backendStatusText.innerText = `Backend: ${status}`;
    }
  });

  // Query initial backend status on startup
  if (window.electronAPI.getBackendStatus) {
    window.electronAPI.getBackendStatus().then((status) => {
      if (status === 'connected') {
        backendStatusPill.className = 'status-pill online';
        backendStatusText.innerText = 'Backend: Online';
      } else {
        backendStatusPill.className = 'status-pill offline';
        backendStatusText.innerText = `Backend: ${status}`;
      }
    }).catch(() => {});
  }
}

// Initial setup
STANDARDIZED_FIELDS.forEach(m => registerDomTarget(m));
renderExtractorMappings();

// Initial extraction and start continuous live streaming
setTimeout(() => {
  runExtractNow();
  startContinuousStream();
}, 800);
