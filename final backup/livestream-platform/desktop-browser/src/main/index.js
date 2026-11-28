const { app, BrowserWindow } = require('electron');
const path = require('path');
const http = require('http');
const ViewManager = require('./view-manager');
const BackendClient = require('../monitoring/processor/backend-client');
const { setupIpcHandlers } = require('./ipc-handlers');
const defaultConfig = require('../config/default-config');

let mainWindow = null;
let viewManager = null;
let backendClient = null;

function ensureTestSource() {
  if (process.env.ENABLE_MOCK_TEST_SOURCE !== 'true') {
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    function startEmbedded() {
      try {
        const express = require('express');
        const cors = require('cors');
        const testApp = express();
        testApp.use(cors());
        testApp.use(express.json());
        testApp.use(express.static(path.join(__dirname, '../../../test-source/public')));

        const MATCH_FEEDS = {
          'match-cricket-2026-001': {
            matchId: 'match-cricket-2026-001',
            matchTitle: 'ICC World Championship: India vs Australia',
            seriesName: 'ICC World T20 Championship 2026',
            format: 'T20I',
            venue: 'Melbourne Cricket Ground, Melbourne',
            battingTeam: 'India',
            bowlingTeam: 'Australia',
            battingFlag: '🇮🇳',
            bowlingFlag: '🇦🇺',
            runs: 154,
            wickets: 3,
            overs: '16.4',
            runRate: 9.24,
            target: 185,
            matchStatus: 'LIVE - 1st Innings',
            recentBall: 'Single taken to deep mid-wicket by Kohli'
          },
          'match-cricket-2026-002': {
            matchId: 'match-cricket-2026-002',
            matchTitle: 'T20 Super Series: England vs South Africa',
            seriesName: 'England Tour of South Africa 2026',
            format: 'T20I',
            venue: "Lord's Cricket Ground, London",
            battingTeam: 'England',
            bowlingTeam: 'South Africa',
            battingFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
            bowlingFlag: '🇿🇦',
            runs: 138,
            wickets: 4,
            overs: '15.2',
            runRate: 9.00,
            target: 175,
            matchStatus: 'LIVE - 1st Innings',
            recentBall: 'FOUR! Jos Buttler ramps it over short fine leg'
          },
          'match-cricket-2026-003': {
            matchId: 'match-cricket-2026-003',
            matchTitle: 'Tri-Nation Trophy: Pakistan vs New Zealand',
            seriesName: 'Trans-Pacific Trophy 2026',
            format: 'ODI',
            venue: 'Eden Park, Auckland',
            battingTeam: 'Pakistan',
            bowlingTeam: 'New Zealand',
            battingFlag: '🇵🇰',
            bowlingFlag: '🇳🇿',
            runs: 162,
            wickets: 5,
            overs: '17.5',
            runRate: 9.08,
            target: 190,
            matchStatus: 'LIVE - 1st Innings',
            recentBall: 'SIX! Babar Azam steps out and lofts it over long-on'
          }
        };

        testApp.get('/cricket-live-score', (req, res) => {
          res.sendFile(path.join(__dirname, '../../../test-source/public/matches-hub.html'));
        });
        testApp.get('/cricket-live', (req, res) => {
          res.sendFile(path.join(__dirname, '../../../test-source/public/index.html'));
        });
        testApp.get('/api/matches', (req, res) => {
          res.json({ status: 'success', data: Object.values(MATCH_FEEDS) });
        });
        testApp.get('/api/feed/score', (req, res) => {
          const matchId = req.query.matchId || 'match-cricket-2026-001';
          res.json({
            status: 'success',
            authorized: true,
            data: MATCH_FEEDS[matchId] || MATCH_FEEDS['match-cricket-2026-001']
          });
        });
        testApp.post('/api/feed/update', (req, res) => {
          const matchId = req.body.matchId || 'match-cricket-2026-001';
          if (MATCH_FEEDS[matchId]) {
            Object.assign(MATCH_FEEDS[matchId], req.body);
          }
          res.json({ status: 'success', match: MATCH_FEEDS[matchId] });
        });
        const server = testApp.listen(4000, () => {
          console.log('🏏 [Browser Auto-Runner] Embedded test source ready at http://localhost:4000/cricket-live');
          resolve(true);
        });
        server.on('error', (err) => {
          console.log('[Browser Auto-Runner] Port 4000 already active:', err.message);
          resolve(true);
        });
      } catch (err) {
        console.warn('[Browser Auto-Runner] Fallback failed:', err.message);
        resolve(false);
      }
    }

    const req = http.get('http://localhost:4000/cricket-live', (res) => {
      if (res.statusCode === 200) {
        resolve(true);
      } else {
        startEmbedded();
      }
    });
    req.on('error', () => {
      startEmbedded();
    });
    req.setTimeout(800, () => {
      req.destroy();
      startEmbedded();
    });
  });
}

async function createWindow() {
  // Ensure test source is available before loading initial page
  await ensureTestSource();

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#0f172a',
    title: 'LiveStream Browser – Web Data Monitoring Platform',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });

  // Setup Backend client
  backendClient = new BackendClient(
    defaultConfig.backendApiUrl.replace(/\/events$/, ''),
    defaultConfig.backendSocketUrl
  );
  backendClient.setSourceInfo(defaultConfig.defaultSourceId, defaultConfig.defaultSourceName);
  backendClient.connectSocket((status) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('backend:status', status);
    }
  });

  // Setup ViewManager
  viewManager = new ViewManager(mainWindow, backendClient, defaultConfig);

  // Setup IPC Handlers
  setupIpcHandlers(viewManager, backendClient, defaultConfig);

  mainWindow.webContents.on('did-finish-load', () => {
    const status = backendClient && backendClient.isConnected ? 'connected' : 'connecting';
    mainWindow.webContents.send('backend:status', status);
  });

  // Load the desktop browser top navbar and developer panel UI
  await mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  // Create the default active tab with the cricket live feed
  viewManager.createTab(defaultConfig.defaultUrl);

  // Handle window resizing to keep WebContentsView in bounds
  mainWindow.on('resize', () => {
    viewManager.updateBounds();
  });

  mainWindow.on('closed', () => {
    backendClient.disconnect();
    mainWindow = null;
    viewManager = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
