module.exports = {
  defaultUrl: 'https://crex.com/',
  backendApiUrl: 'http://localhost:5000/api/events',
  backendSocketUrl: 'http://localhost:5000',
  defaultSourceId: 'source-desktop-browser-01',
  defaultSourceName: 'LiveStream Desktop Browser',
  defaultDomainAllowlist: ['localhost', '127.0.0.1', 'crex.com', 'www.crex.com'],
  defaultSelectors: [
    { fieldName: 'match_name', selector: '#match-title', dataType: 'string', detectionMode: 'childList' },
    { fieldName: 'batting_team', selector: '#batting-team', dataType: 'string', detectionMode: 'childList' },
    { fieldName: 'bowling_team', selector: '#bowling-team', dataType: 'string', detectionMode: 'childList' },
    { fieldName: 'runs', selector: '#score-runs', dataType: 'number', detectionMode: 'characterData' },
    { fieldName: 'wickets', selector: '#score-wickets', dataType: 'number', detectionMode: 'characterData' },
    { fieldName: 'overs', selector: '#score-overs', dataType: 'string', detectionMode: 'characterData' },
    { fieldName: 'run_rate', selector: '#run-rate', dataType: 'float', detectionMode: 'characterData' },
    { fieldName: 'match_status', selector: '#match-status', dataType: 'string', detectionMode: 'childList' },
    { fieldName: 'special_text', selector: '.result-box, .team-result, #special-text', dataType: 'string', detectionMode: 'characterData' }
  ]
};
