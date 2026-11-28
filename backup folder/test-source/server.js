const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory multi-match state repository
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
    recentBall: 'Single taken to deep mid-wicket by Kohli',
    lastUpdated: new Date().toISOString()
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
    recentBall: 'FOUR! Jos Buttler ramps it over short fine leg',
    lastUpdated: new Date().toISOString()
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
    recentBall: 'SIX! Babar Azam steps out and lofts it over long-on',
    lastUpdated: new Date().toISOString()
  }
};

// API: List all matches
app.get('/api/matches', (req, res) => {
  res.json({
    status: 'success',
    data: Object.values(MATCH_FEEDS)
  });
});

// API: Single match feed
app.get('/api/feed/score', (req, res) => {
  const matchId = req.query.matchId || 'match-cricket-2026-001';
  const match = MATCH_FEEDS[matchId] || MATCH_FEEDS['match-cricket-2026-001'];
  res.json({
    status: 'success',
    authorized: true,
    data: match
  });
});

// API: Update match score
app.post('/api/feed/update', (req, res) => {
  const matchId = req.body.matchId || 'match-cricket-2026-001';
  if (!MATCH_FEEDS[matchId]) {
    MATCH_FEEDS[matchId] = { matchId, ...req.body };
  } else {
    MATCH_FEEDS[matchId] = {
      ...MATCH_FEEDS[matchId],
      ...req.body,
      lastUpdated: new Date().toISOString()
    };
  }
  res.json({ status: 'updated', data: MATCH_FEEDS[matchId] });
});

// Route: Multi-match live score directory (like /cricket-live-score)
app.get('/cricket-live-score', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'matches-hub.html'));
});

// Route: Single match live scorecard page
app.get('/cricket-live', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Root redirects to /cricket-live-score
app.get('/', (req, res) => {
  res.redirect('/cricket-live-score');
});

app.listen(PORT, () => {
  console.log(`🏏 [Test Source] Multi-Match Live Hub running at http://localhost:${PORT}/cricket-live-score`);
  console.log(`📡 [Test Source] Individual Match Feeds at http://localhost:${PORT}/cricket-live?matchId=...`);
});
