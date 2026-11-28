const crypto = require('crypto');

class Deduplicator {
  constructor(maxSize = 1000) {
    this.maxSize = maxSize;
    this.seenEventIds = new Set();
    this.lastMatchStates = new Map(); // matchId -> signature
    this.sequenceTracker = new Map(); // matchId -> lastSequenceNumber
  }

  isDuplicateEventId(eventId) {
    if (!eventId) return false;
    if (this.seenEventIds.has(eventId)) {
      return true;
    }
    if (this.seenEventIds.size >= this.maxSize) {
      const first = this.seenEventIds.values().next().value;
      this.seenEventIds.delete(first);
    }
    this.seenEventIds.add(eventId);
    return false;
  }

  computePayloadSignature(payload) {
    if (!payload) return '';
    try {
      const normalized = JSON.stringify(payload, Object.keys(payload).sort());
      return crypto.createHash('md5').update(normalized).digest('hex');
    } catch {
      return '';
    }
  }

  isDuplicateState(matchId, payload) {
    if (!matchId || !payload) return false;
    const sig = this.computePayloadSignature(payload);
    const lastSig = this.lastMatchStates.get(matchId);
    if (lastSig === sig) {
      return true;
    }
    this.lastMatchStates.set(matchId, sig);
    return false;
  }

  getNextSequence(matchId) {
    const current = this.sequenceTracker.get(matchId) || 0;
    const next = current + 1;
    this.sequenceTracker.set(matchId, next);
    return next;
  }

  clear() {
    this.seenEventIds.clear();
    this.lastMatchStates.clear();
    this.sequenceTracker.clear();
  }
}

module.exports = new Deduplicator();
