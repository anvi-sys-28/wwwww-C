const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const assert = require('assert');

app.whenReady().then(async () => {
  console.log('🧪 Starting CREX Live Match Format Extraction Verification...');

  const win = new BrowserWindow({
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: false
    }
  });

  // Load a simulated CREX page with the real CREX title and DOM elements
  const sampleCrexHtml = `
  <!DOCTYPE html>
  <html>
  <head>
    <title>Rocks 69-3 (10.1) (Lehan Botha 13(15), Jhedli van Briesies 2(3)) vs Warriors 64th-Match | CSA Pro T20 Cup 2026 - CREX</title>
  </head>
  <body>
    <h1>Rocks Vs WAR, 64th T20, CSA T20 2026 Live</h1>
    <div class="team-name team-1">Rocks</div>
    <div class="team-name team-2">Warriors</div>
    <div class="team-result">
      <div class="result-box"><span class="font3">Innings Break</span></div>
    </div>
    <div class="score-card">
      <span class="score-text">69-3</span>
      <span class="overs-text">10.1</span>
      <span>CRR : 6.79</span>
    </div>
    <div class="commentary">
      10.1: 1 run to Lehan Botha, worked into the deep cover region.
    </div>
  </body>
  </html>
  `;

  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(sampleCrexHtml)}`);

  // Inject observer script
  const observerScript = fs.readFileSync(path.resolve(__dirname, '../src/preload/injected-observer.js'), 'utf8');
  await win.webContents.executeJavaScript(observerScript);

  // Extract with default selectors (which won't match, so fallback kicks in!)
  const detailed = await win.webContents.executeJavaScript(`
    window.__livestreamObserverEngine.extractDetailedValues([])
  `);

  console.log('Extracted CREX payload:');
  console.log(JSON.stringify(detailed.payload, null, 2));

  assert.strictEqual(detailed.payload.batting_team, 'Rocks');
  assert.strictEqual(detailed.payload.bowling_team, 'Warriors');
  assert.strictEqual(detailed.payload.runs, 69);
  assert.strictEqual(detailed.payload.wickets, 3);
  assert.strictEqual(detailed.payload.overs, '10.1');
  assert.strictEqual(detailed.payload.run_rate, 6.79);
  assert.strictEqual(detailed.payload.match_status, 'LIVE');
  assert.strictEqual(detailed.payload.special_text, 'Innings Break');

  console.log('\n🎉 CREX LIVE MATCH EXTRACTION VERIFIED ACCURATELY!\n');
  app.exit(0);
});
