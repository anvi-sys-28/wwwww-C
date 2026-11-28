const matchService = require('../services/matchService');
const Match = require('../models/Match');

async function listMatches(req, res, next) {
  try {
    const matches = await matchService.getAllMatches(req.query);
    res.json({
      success: true,
      data: matches
    });
  } catch (err) {
    next(err);
  }
}

async function getMatch(req, res, next) {
  try {
    const { id } = req.params;
    const match = await matchService.getMatchById(id);
    if (!match) {
      return res.status(404).json({
        success: false,
        error: `Match ${id} not found`
      });
    }
    res.json({
      success: true,
      data: match
    });
  } catch (err) {
    next(err);
  }
}

async function createOrUpdateMatch(req, res, next) {
  try {
    const { externalMatchId, matchName, teamA, teamB, currentScore, currentOvers, matchStatus } = req.body;
    if (!externalMatchId) {
      return res.status(400).json({ success: false, error: 'externalMatchId is required' });
    }

    const match = await Match.findOneAndUpdate(
      { externalMatchId },
      {
        $set: {
          matchName: matchName || `Match ${externalMatchId}`,
          teamA: teamA || 'Team A',
          teamB: teamB || 'Team B',
          currentScore: currentScore || {},
          currentOvers: currentOvers || '0.0',
          matchStatus: matchStatus || 'LIVE',
          lastUpdated: new Date()
        }
      },
      { upsert: true, new: true }
    );

    res.status(201).json({
      success: true,
      data: match
    });
  } catch (err) {
    next(err);
  }
}

async function addComment(req, res, next) {
  try {
    const { id } = req.params;
    const { author, text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, error: 'Comment text is required' });
    }
    const result = await matchService.addCommentToMatch(id, { author, text });
    res.status(201).json({ success: true, data: result.comment });
  } catch (err) {
    next(err);
  }
}

async function likeComment(req, res, next) {
  try {
    const { id, commentId } = req.params;
    await matchService.likeComment(id, commentId);
    res.json({ success: true, message: 'Comment liked' });
  } catch (err) {
    next(err);
  }
}

async function syncLiveMatches(req, res, next) {
  try {
    const { activeMatches = [] } = req.body;
    const updated = await matchService.syncActiveMatches(activeMatches);

    // Broadcast sync to all clients
    const { broadcast } = require('../sockets/socketHandler');
    const SOCKET_EVENTS = require('../sockets/events');
    broadcast(SOCKET_EVENTS.MATCHES_SYNC || 'matches_sync', {
      matches: updated,
      count: updated.length,
      timestamp: new Date()
    });

    res.json({
      success: true,
      count: updated.length,
      data: updated
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listMatches,
  getMatch,
  createOrUpdateMatch,
  addComment,
  likeComment,
  syncLiveMatches
};
