const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const assert = require('assert');

app.whenReady().then(async () => {
  console.log('🧪 Starting Multi-Match Discovery & Extraction Verification...');

  // 1. Load multi-match directory HTML
  const hubWin = new BrowserWindow({
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: false
    }
  });

  const hubPath = path.resolve(__dirname, '../../test-source/public/matches-hub.html');
  await hubWin.loadFile(hubPath);

  // 2. Mock /api/matches data in the page context to test discovery
  await hubWin.webContents.executeJavaScript(`
    window.testMatches = [
      { matchId: 'match-cricket-2026-001', matchTitle: 'India vs Australia', battingTeam: 'India', bowlingTeam: 'Australia', runs: 154, wickets: 3, overs: '16.4', runRate: 9.24, target: 185, battingFlag: '🇮🇳', bowlingFlag: '🇦🇺', format: 'T20I' },
      { matchId: 'match-cricket-2026-002', matchTitle: 'England vs South Africa', battingTeam: 'England', bowlingTeam: 'South Africa', runs: 138, wickets: 4, overs: '15.2', runRate: 9.00, target: 175, battingFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', bowlingFlag: '🇿🇦', format: 'T20I' },
      { matchId: 'match-cricket-2026-003', matchTitle: 'Pakistan vs New Zealand', battingTeam: 'Pakistan', bowlingTeam: 'New Zealand', runs: 162, wickets: 5, overs: '17.5', runRate: 9.08, target: 190, battingFlag: '🇵🇰', bowlingFlag: '🇳🇿', format: 'ODI' }
    ];
    // populate grid
    const grid = document.getElementById('matches-grid');
    grid.innerHTML = '';
    window.testMatches.forEach(m => {
      const card = document.createElement('div');
      card.innerHTML = '<a href="/cricket-live?matchId=' + m.matchId + '" target="_blank" class="btn-open-match">Open in Tab ➔</a>';
      grid.appendChild(card);
    });
  `);

  // 3. Test ongoing match link discovery routine
  const discoveredLinks = await hubWin.webContents.executeJavaScript(`
    (function() {
      const links = Array.from(document.querySelectorAll('a[href*="/cricket-live?matchId="], a.btn-open-match'));
      const urls = [];
      links.forEach(a => {
        if (a.href && !urls.includes(a.href)) urls.push(a.href);
      });
      return urls;
    })()
  `);

  console.log('✅ Discovered ongoing match URLs:', discoveredLinks);
  assert(discoveredLinks.length === 3, 'Should have discovered exactly 3 live match links');

  // 4. Test matchId extraction from each URL
  const matchIds = discoveredLinks.map(url => {
    const parsed = new URL(url);
    return parsed.searchParams.get('matchId');
  });

  console.log('✅ Extracted matchIds:', matchIds);
  assert(matchIds.includes('match-cricket-2026-001'), 'Should contain match-cricket-2026-001');
  assert(matchIds.includes('match-cricket-2026-002'), 'Should contain match-cricket-2026-002');
  assert(matchIds.includes('match-cricket-2026-003'), 'Should contain match-cricket-2026-003');

  // 5. Test individual match tab simulation
  const matchWin = new BrowserWindow({
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: false
    }
  });

  const singleMatchPath = path.resolve(__dirname, '../../test-source/public/index.html');
  await matchWin.loadFile(singleMatchPath, { query: { matchId: 'match-cricket-2026-002' } });

  const observerScript = fs.readFileSync(path.resolve(__dirname, '../src/preload/injected-observer.js'), 'utf8');
  await matchWin.webContents.executeJavaScript(observerScript);

  const selectors = [
    { fieldName: 'match_name', selector: '#match-title' },
    { fieldName: 'batting_team', selector: '#batting-team' },
    { fieldName: 'bowling_team', selector: '#bowling-team' },
    { fieldName: 'runs', selector: '#score-runs' },
    { fieldName: 'wickets', selector: '#score-wickets' },
    { fieldName: 'overs', selector: '#score-overs' },
    { fieldName: 'run_rate', selector: '#run-rate' },
    { fieldName: 'match_status', selector: '#match-status' }
  ];

  const extracted = await matchWin.webContents.executeJavaScript(`
    window.__livestreamObserverEngine.extractDetailedValues(${JSON.stringify(selectors)})
  `);

  console.log('✅ Extracted values from tab with query matchId:');
  console.log(JSON.stringify(extracted.payload, null, 2));

  assert(extracted.payload.runs === 154, 'Runs should be accurately extracted');
  assert(extracted.payload.batting_team === 'India', 'Batting team should be extracted');

  console.log('\n🎉 MULTI-MATCH DISCOVERY & EXTRACTION VERIFICATION PASSED SUCCESSFULLY!\n');
  app.exit(0);
});
