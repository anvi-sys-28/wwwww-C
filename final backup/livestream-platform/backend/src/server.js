require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { Server } = require('socket.io');

const { connectDB } = require('./config/database');
const routes = require('./routes');
const { initSocket } = require('./sockets/socketHandler');
const { errorHandler } = require('./middleware/errorHandler');
const logger = require('./utils/logger');
const Source = require('./models/Source');
const MonitoringConfiguration = require('./models/MonitoringConfiguration');

const app = express();
const server = http.createServer(app);

// CORS configuration - allow browser app, dashboard (port 5173 / 3000), and test client
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000,http://localhost:4000').split(',');

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, electron file:// or direct fetch)
      if (!origin || allowedOrigins.includes(origin) || origin.startsWith('http://localhost') || origin.startsWith('file://')) {
        callback(null, true);
      } else {
        callback(null, true); // Dev permissive
      }
    },
    credentials: true
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Mount API routes
app.use('/api', routes);

// Global Error Handler
app.use(errorHandler);

// Setup Socket.IO
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  },
  pingInterval: 10000,
  pingTimeout: 5000
});

initSocket(io);

// Seed default initial source and configuration if database is fresh
async function seedDefaults() {
  try {
    const sourceCount = await Source.countDocuments();
    if (sourceCount === 0) {
      const defaultSource = await Source.create({
        name: 'Local Authorized Cricket Feed',
        websiteUrl: 'http://localhost:4000/cricket-live',
        sourceType: 'cricket_feed',
        status: 'active',
        authorized: true,
        description: 'Demonstration live match stream with permitted data access'
      });

      await MonitoringConfiguration.create({
        sourceId: defaultSource._id,
        monitoringName: 'Live Match Score',
        targetUrl: 'http://localhost:4000/cricket-live',
        selectors: [
          { fieldName: 'match_name', selector: '#match-title', dataType: 'string', detectionMode: 'childList' },
          { fieldName: 'batting_team', selector: '#batting-team', dataType: 'string', detectionMode: 'childList' },
          { fieldName: 'bowling_team', selector: '#bowling-team', dataType: 'string', detectionMode: 'childList' },
          { fieldName: 'runs', selector: '#score-runs', dataType: 'number', detectionMode: 'characterData' },
          { fieldName: 'wickets', selector: '#score-wickets', dataType: 'number', detectionMode: 'characterData' },
          { fieldName: 'overs', selector: '#score-overs', dataType: 'string', detectionMode: 'characterData' },
          { fieldName: 'run_rate', selector: '#run-rate', dataType: 'float', detectionMode: 'characterData' },
          { fieldName: 'match_status', selector: '#match-status', dataType: 'string', detectionMode: 'childList' }
        ],
        enabled: true,
        configuration: {
          pollIntervalMs: 2000,
          debounceMs: 200,
          domainAllowlist: ['localhost', '127.0.0.1'],
          backendDestination: '/api/events'
        }
      });
      logger.info('🌱 Seeded default authorized source and monitoring configuration');
    }

    const Match = require('./models/Match');
    const { buildDefaultScorecard } = require('./services/matchService');
    const matchCount = await Match.countDocuments();
    if (matchCount === 0 && process.env.SEED_MOCK_MATCHES === 'true') {
      // Seed fallback fixtures only if explicitly requested for offline mock testing
      await Match.create({
        externalMatchId: 'match-cricket-2026-001',
        matchName: 'ICC World Championship: India vs Australia',
        format: 'T20I',
        tournament: 'ICC World Championship 2026',
        seriesName: 'ICC Championship Cup',
        venue: 'Melbourne Cricket Ground, Melbourne',
        teamA: 'India',
        teamB: 'Australia',
        battingTeam: 'India',
        bowlingTeam: 'Australia',
        currentScore: { runs: 154, wickets: 3, overs: '16.4', runRate: 9.24, target: 185 },
        currentOvers: '16.4',
        matchStatus: 'LIVE',
        recentBalls: [
          'Single worked away neatly into the deep on the on-side.',
          'FOUR! Pierced the off-side field with surgical precision!',
          'WICKET! Edged and taken cleanly by the wicketkeeper!',
          'Single taken to deep mid-wicket by Kohli'
        ],
        ballByBall: [
          { ballString: '16.4', event: '1', runs: 154, commentary: 'Single taken to deep mid-wicket by Kohli' },
          { ballString: '16.3', event: 'W', runs: 153, commentary: 'WICKET! Edged and taken cleanly by Matthew Wade!' },
          { ballString: '16.2', event: '4', runs: 153, commentary: 'FOUR! Smashed through extra cover with pure authority!' },
          { ballString: '16.1', event: '1', runs: 149, commentary: 'Single pushed into the off side, quick exchange.' }
        ],
        scorecard: buildDefaultScorecard('India', 'Australia', 154, 3, '16.4', 9.24)
      });
      logger.info('🌱 Seeded default cricket matches for offline testing');
    }
  } catch (err) {
    logger.warn('Seed defaults skipped or encountered error:', err.message);
  }
}

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    await seedDefaults();

    server.listen(PORT, () => {
      logger.info(`🚀 [Backend Server] Listening on http://localhost:${PORT}`);
      logger.info(`📡 [Socket.IO] Ready for connections on port ${PORT}`);
    });
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, server };
