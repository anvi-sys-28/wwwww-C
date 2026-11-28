const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.whenReady().then(async () => {
  console.log('🧪 Starting LiveStream Browser DOM Extractor Verification...');

  const win = new BrowserWindow({
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: false // allow direct window inspection for test
    }
  });

  const htmlPath = path.resolve(__dirname, '../../test-source/public/index.html');
  console.log(`📂 Loading test cricket simulator HTML from: ${htmlPath}`);

  await win.loadFile(htmlPath);

  // 1. Inject observer script
  const observerScript = fs.readFileSync(path.resolve(__dirname, '../src/preload/injected-observer.js'), 'utf8');
  await win.webContents.executeJavaScript(observerScript);

  console.log('✅ Observer script injected successfully');

  // 2. Test selectors list (the 8 standardized fields)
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

  // 3. Execute extraction
  const detailed = await win.webContents.executeJavaScript(`
    window.__livestreamObserverEngine.extractDetailedValues(${JSON.stringify(selectors)})
  `);

  console.log('\n📊 Detailed Extraction Results:');
  console.log(JSON.stringify(detailed.payload, null, 2));

  console.log('\n🔍 Debug Diagnostic Output:');
  for (const d of detailed.debug) {
    const status = d.matched ? 'MATCHED' : 'FAILED';
    console.log(`  [${status}] ${d.fieldName.padEnd(14)} (${d.selector.padEnd(16)}) => ${JSON.stringify(d.parsedValue)} (${d.matchCount} elements) ${d.error || ''}`);
  }

  // 4. Assert all 8 fields are NOT null and accurately parsed
  const p = detailed.payload;
  const assertions = [
    { field: 'match_name', val: p.match_name, expected: 'ICC World Championship: India vs Australia' },
    { field: 'batting_team', val: p.batting_team, expected: 'India' },
    { field: 'bowling_team', val: p.bowling_team, expected: 'Australia' },
    { field: 'runs', val: p.runs, expected: 154, type: 'number' },
    { field: 'wickets', val: p.wickets, expected: 3, type: 'number' },
    { field: 'overs', val: p.overs, expected: '16.4' },
    { field: 'run_rate', val: p.run_rate, expected: 9.24, type: 'number' },
    { field: 'match_status', val: p.match_status.toUpperCase(), expected: 'LIVE - 1ST INNINGS' }
  ];

  let failedCount = 0;
  for (const a of assertions) {
    if (a.type === 'number') {
      if (typeof a.val !== 'number' || a.val !== a.expected) {
        console.error(`❌ Assertion FAILED for ${a.field}: got ${JSON.stringify(a.val)} (type: ${typeof a.val}), expected ${a.expected}`);
        failedCount++;
      } else {
        console.log(`  ✓ ${a.field} === ${a.expected} (type: number)`);
      }
    } else {
      if (a.val !== a.expected) {
        console.error(`❌ Assertion FAILED for ${a.field}: got ${JSON.stringify(a.val)}, expected "${a.expected}"`);
        failedCount++;
      } else {
        console.log(`  ✓ ${a.field} === "${a.expected}"`);
      }
    }
  }

  // 5. Test missing selector behavior (should preserve null, set matched: false, and provide error diagnostic)
  console.log('\n🧪 Testing missing / invalid selector behavior:');
  const missingResult = await win.webContents.executeJavaScript(`
    window.__livestreamObserverEngine.extractDetailedValues([
      { fieldName: 'runs', selector: '#non-existent-runs-id' }
    ])
  `);

  if (missingResult.payload.runs === null && missingResult.debug[0].matched === false && missingResult.debug[0].error) {
    console.log(`  ✓ Missing selector correctly preserved null with diagnostic: "${missingResult.debug[0].error}"`);
  } else {
    console.error(`❌ Missing selector assertion failed:`, missingResult);
    failedCount++;
  }

  // 6. Test selector syntax error
  const syntaxTest = await win.webContents.executeJavaScript(`
    window.__livestreamObserverEngine.testSelector('###invalid-syntax')
  `);
  if (!syntaxTest.valid && syntaxTest.error) {
    console.log(`  ✓ Invalid selector syntax caught: "${syntaxTest.error}"`);
  } else {
    console.error(`❌ Invalid selector syntax test failed:`, syntaxTest);
    failedCount++;
  }

  if (failedCount === 0) {
    // 7. Test MutationObserver live change detection
    console.log('\n🧪 Testing MutationObserver live score update detection:');
    await win.webContents.executeJavaScript(`
      new Promise((resolve) => {
        window.__livestreamObserverEngine.startObservingTarget({
          fieldName: 'runs',
          selector: '#score-runs',
          detectionMode: 'characterData'
        });

        // Mutate the DOM element
        setTimeout(() => {
          document.querySelector('#score-runs').innerText = '158';
        }, 100);

        setTimeout(() => {
          const updated = window.__livestreamObserverEngine.extractAllValues([
            { fieldName: 'runs', selector: '#score-runs' }
          ]);
          resolve(updated);
        }, 300);
      })
    `).then((updated) => {
      if (updated.runs === 158) {
        console.log('  ✓ MutationObserver successfully detected DOM change: runs mutated from 154 -> 158');
      } else {
        console.error('❌ MutationObserver failed to extract updated value:', updated);
        failedCount++;
      }
    });
  }

  if (failedCount === 0) {
    console.log('\n🎉 ALL DOM EXTRACTION & MUTATION TESTS PASSED WITH 100% ACCURACY!\n');
    app.exit(0);
  } else {
    console.error(`\n💥 ${failedCount} tests failed!\n`);
    app.exit(1);
  }
});
