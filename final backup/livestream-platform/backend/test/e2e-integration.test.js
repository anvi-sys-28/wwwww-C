const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { io: ClientIO } = require('socket.io-client');
const { app, server } = require('../src/server');
const { connectDB, disconnectDB } = require('../src/config/database');
const Match = require('../src/models/Match');
const MonitoringEvent = require('../src/models/MonitoringEvent');

const TEST_PORT = 5055;

test('End-to-End Real-Time Data Synchronization Pipeline', async (t) => {
  // 1. Connect to database and start server on test port
  await connectDB();
  await new Promise((resolve) => server.listen(TEST_PORT, resolve));

  t.after(async () => {
    server.close();
    await disconnectDB();
  });

  // 2. Connect Socket.IO client simulating the React Dashboard
  const socketClient = ClientIO(`http://localhost:${TEST_PORT}`, {
    transports: ['websocket'],
    forceNew: true
  });

  await new Promise((resolve, reject) => {
    socketClient.on('connect', resolve);
    socketClient.on('connect_error', reject);
    setTimeout(() => reject(new Error('Socket connection timeout')), 4000);
  });

  assert.ok(socketClient.connected, 'Dashboard socket client should be connected');

  // 3. Prepare to catch the real-time broadcast
  let receivedBroadcast = null;
  const broadcastPromise = new Promise((resolve) => {
    socketClient.on('score_update', (data) => {
      receivedBroadcast = data;
      resolve(data);
    });
  });

  // 4. Send standardized event from browser via REST POST /api/events
  const sampleEvent = {
    eventId: 'e2e-test-event-' + Date.now(),
    source: 'authorized-cricket-source-e2e',
    eventType: 'score_update',
    matchId: 'match-e2e-001',
    timestamp: new Date().toISOString(),
    data: {
      matchName: 'ICC World Championship Final: India vs Australia',
      battingTeam: 'India',
      bowlingTeam: 'Australia',
      runs: 175,
      wickets: 4,
      overs: '18.3',
      runRate: 9.46,
      matchStatus: 'LIVE'
    }
  };

  const response = await fetch(`http://localhost:${TEST_PORT}/api/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sampleEvent)
  });

  assert.equal(response.status, 201, 'POST /api/events should return 201 Created');
  const postResult = await response.json();
  assert.equal(postResult.success, true);
  assert.equal(postResult.duplicate, false);

  // 5. Verify MongoDB persistence
  const savedEvent = await MonitoringEvent.findOne({ eventId: sampleEvent.eventId });
  assert.ok(savedEvent, 'Event should be persisted in MongoDB MonitoringEvent collection');
  assert.equal(savedEvent.payload.runs, 175);

  const savedMatch = await Match.findOne({ externalMatchId: 'match-e2e-001' });
  assert.ok(savedMatch, 'Match should be upserted in MongoDB Match collection');
  assert.equal(savedMatch.currentScore.runs, 175);
  assert.equal(savedMatch.currentScore.wickets, 4);
  assert.equal(savedMatch.currentOvers, '18.3');

  // 6. Verify Socket.IO delivered real-time update to dashboard client
  const broadcastData = await broadcastPromise;
  assert.ok(broadcastData, 'Socket.IO must broadcast score_update to dashboard client');
  assert.equal(broadcastData.matchId, 'match-e2e-001');
  assert.equal(broadcastData.data.runs, 175);
  assert.equal(broadcastData.data.wickets, 4);

  // 7. Verify Duplicate Detection prevents identical update
  const dupResponse = await fetch(`http://localhost:${TEST_PORT}/api/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sampleEvent)
  });
  const dupResult = await dupResponse.json();
  assert.equal(dupResult.duplicate, true, 'Duplicate event must be flagged and not re-broadcast');

  // 8. Verify GET /api/matches returns the match
  const matchesRes = await fetch(`http://localhost:${TEST_PORT}/api/matches`);
  const matchesData = await matchesRes.json();
  assert.equal(matchesData.success, true);
  const found = matchesData.data.find(m => m.externalMatchId === 'match-e2e-001');
  assert.ok(found, 'GET /api/matches must list the updated match');
  assert.equal(found.currentScore.runs, 175);

  socketClient.disconnect();
});
