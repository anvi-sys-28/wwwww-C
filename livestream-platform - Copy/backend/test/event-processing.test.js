const test = require('node:test');
const assert = require('node:assert/strict');
const { validateAndNormalizeEvent } = require('../src/validators/eventValidator');
const deduplicator = require('../src/utils/deduplicator');
const { sanitizeHeaders, isDomainAllowed } = require('../../desktop-browser/src/monitoring/network/sanitizer');

test('Event Validator correctly normalizes cricket score events', () => {
  const raw = {
    eventId: 'test-event-001',
    source: 'authorized-cricket-source',
    eventType: 'score_update',
    matchId: 'match-001',
    timestamp: '2026-11-05T10:00:00.000Z',
    data: {
      battingTeam: 'Team A',
      bowlingTeam: 'Team B',
      runs: '145',
      wickets: '3',
      overs: '16.4',
      runRate: '8.70',
      matchStatus: 'LIVE'
    }
  };

  const result = validateAndNormalizeEvent(raw);
  assert.equal(result.isValid, true);
  assert.equal(result.event.payload.runs, 145);
  assert.equal(result.event.payload.wickets, 3);
  assert.equal(result.event.payload.runRate, 8.7);
  assert.equal(result.event.payload.matchStatus, 'LIVE');
});

test('Event Validator rejects invalid event without eventId or source', () => {
  const invalid = {
    eventType: 'score_update',
    matchId: 'match-001'
  };

  const result = validateAndNormalizeEvent(invalid);
  assert.equal(result.isValid, false);
  assert.ok(result.errors.length >= 2);
});

test('Deduplicator detects duplicate eventId and duplicate state', () => {
  deduplicator.clear();

  const id = 'evt-unique-123';
  assert.equal(deduplicator.isDuplicateEventId(id), false);
  assert.equal(deduplicator.isDuplicateEventId(id), true);

  const matchId = 'match-100';
  const stateA = { runs: 100, wickets: 2, overs: '12.0' };
  const stateB = { runs: 100, wickets: 2, overs: '12.0' }; // identical
  const stateC = { runs: 101, wickets: 2, overs: '12.1' }; // changed

  assert.equal(deduplicator.isDuplicateState(matchId, stateA), false); // first time, not dup
  assert.equal(deduplicator.isDuplicateState(matchId, stateB), true);  // duplicate state!
  assert.equal(deduplicator.isDuplicateState(matchId, stateC), false); // changed, not dup
});

test('Network Sanitizer strictly redacts cookies, auth tokens, and sensitive headers', () => {
  const rawHeaders = {
    'content-type': 'application/json',
    'cookie': 'session_token=xyz123; user_id=456',
    'set-cookie': 'jwt=abc; Path=/',
    'authorization': 'Bearer supersecrettoken',
    'x-custom-metric': '42'
  };

  const sanitized = sanitizeHeaders(rawHeaders);
  assert.equal(sanitized['cookie'], '[REDACTED]');
  assert.equal(sanitized['set-cookie'], '[REDACTED]');
  assert.equal(sanitized['authorization'], '[REDACTED]');
  assert.equal(sanitized['content-type'], 'application/json');
  assert.equal(sanitized['x-custom-metric'], '42');
});

test('Domain allowlist allows permitted hosts and blocks unauthorized hosts', () => {
  const allowlist = ['localhost', '127.0.0.1', 'authorized-sports.org'];

  assert.equal(isDomainAllowed('http://localhost:4000/cricket-live', allowlist), true);
  assert.equal(isDomainAllowed('http://127.0.0.1:5000/api/feed', allowlist), true);
  assert.equal(isDomainAllowed('https://authorized-sports.org/match/123', allowlist), true);
  assert.equal(isDomainAllowed('https://sub.authorized-sports.org/feed', allowlist), true);
  assert.equal(isDomainAllowed('https://unauthorized-evil-site.com/data', allowlist), false);
});
