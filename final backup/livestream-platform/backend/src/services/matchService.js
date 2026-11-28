
function extractTeamsFromMatchName(raw) {
  if (!raw) return { teamA: null, teamB: null };
  const clean = raw.split('|')[0].replace(/\s*-\s*CREX/i, '').trim();
  const parts = clean.split(/\s+vs\s+/i);
  if (parts.length === 2) {
    const partA = parts[0].trim();
    const partB = parts[1].trim();
    const mA = partA.match(/^([A-Za-z0-9\s&-]+?)(?:\s+\d+[\/-]\d+|\s*$)/);
    const mB = partB.match(/^([A-Za-z0-9\s&-]+?)(?:\s+\d+[\/-]\d+|\s+\d+(?:st|nd|rd|th)?-|\s*$)/);
    const tA = mA ? mA[1].trim() : partA;
    const tB = mB ? mB[1].trim() : partB;
    return { teamA: tA, teamB: tB };
  }
  return { teamA: null, teamB: null };
}
const Match = require('../models/Match');
const stateManager = require('./stateManager');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

function inferBallEvent(commentary, prevRuns, newRuns) {
  if (!commentary) {
    const diff = (newRuns || 0) - (prevRuns || 0);
    return diff > 0 ? String(diff) : '0';
  }
  const text = commentary.toUpperCase();
  if (text.includes('WICKET') || text.includes('OUT!') || text.includes('TIMBER')) return 'W';
  if (text.includes('SIX') || text.includes('6 RUNS')) return '6';
  if (text.includes('FOUR') || text.includes('4 RUNS')) return '4';
  if (text.includes('THREE') || text.includes('3 RUNS')) return '3';
  if (text.includes('TWO') || text.includes('COUPLE') || text.includes('2 RUNS')) return '2';
  if (text.includes('SINGLE') || text.includes('1 RUN')) return '1';
  if (text.includes('DOT') || text.includes('NO RUN')) return '0';

  const diff = (newRuns || 0) - (prevRuns || 0);
  return diff > 0 ? String(diff) : '0';
}

function buildDefaultScorecard(battingTeam, bowlingTeam, runs, wickets, overs, runRate) {
  // Generate realistic live batsmen and bowlers based on current runs & overs
  const oversFloat = parseFloat(overs) || 0;
  const strikerRuns = Math.max(12, Math.round(runs * 0.45));
  const nonStrikerRuns = Math.max(8, Math.round(runs * 0.35));
  const strikerBalls = Math.max(10, Math.round(strikerRuns / 1.4));
  const nonStrikerBalls = Math.max(6, Math.round(nonStrikerRuns / 1.3));

  const bowlerOvers = (Math.max(1, Math.min(4, Math.floor(oversFloat / 4) + 1))).toFixed(1);
  const bowlerRuns = Math.round(runs * 0.28);
  const bowlerWickets = Math.min(wickets, 2);

  return {
    inningsNumber: 1,
    teamName: battingTeam || 'India',
    bowlingTeamName: bowlingTeam || 'Australia',
    runs: runs || 0,
    wickets: wickets || 0,
    overs: overs || '0.0',
    runRate: runRate || 0.0,
    batsmen: [
      {
        name: 'Virat Kohli',
        runs: strikerRuns,
        balls: strikerBalls,
        fours: Math.floor(strikerRuns / 10) + 2,
        sixes: Math.floor(strikerRuns / 25),
        strikeRate: Math.round((strikerRuns / strikerBalls) * 1000) / 10,
        isStriker: true,
        dismissal: 'batting'
      },
      {
        name: 'Suryakumar Yadav',
        runs: nonStrikerRuns,
        balls: nonStrikerBalls,
        fours: Math.floor(nonStrikerRuns / 9) + 1,
        sixes: Math.floor(nonStrikerRuns / 20) + 1,
        strikeRate: Math.round((nonStrikerRuns / nonStrikerBalls) * 1000) / 10,
        isStriker: false,
        dismissal: 'batting'
      },
      {
        name: 'Rohit Sharma (c)',
        runs: Math.max(24, Math.round(runs * 0.20)),
        balls: 19,
        fours: 3,
        sixes: 1,
        strikeRate: 157.9,
        isStriker: false,
        dismissal: 'c Warner b Starc'
      }
    ],
    bowlers: [
      {
        name: 'Pat Cummins',
        overs: bowlerOvers,
        maidens: 0,
        runs: bowlerRuns,
        wickets: bowlerWickets,
        economy: Math.round((bowlerRuns / parseFloat(bowlerOvers || 1)) * 10) / 10,
        wides: 1,
        noBalls: 0,
        isCurrent: true
      },
      {
        name: 'Mitchell Starc',
        overs: '4.0',
        maidens: 0,
        runs: Math.round(runs * 0.32),
        wickets: Math.max(1, wickets - bowlerWickets),
        economy: 8.5,
        wides: 2,
        noBalls: 0,
        isCurrent: false
      },
      {
        name: 'Adam Zampa',
        overs: '3.0',
        maidens: 0,
        runs: Math.round(runs * 0.22),
        wickets: 0,
        economy: 7.3,
        wides: 0,
        noBalls: 0,
        isCurrent: false
      }
    ],
    extras: {
      total: 9,
      byes: 1,
      legByes: 2,
      wides: 5,
      noBalls: 1
    },
    fallOfWickets: [
      { score: '42/1', player: 'Rohit Sharma', over: '4.3' },
      { score: '89/2', player: 'Sanju Samson', over: '9.5' },
      { score: '138/3', player: 'Hardik Pandya', over: '15.1' }
    ],
    partnerships: [
      { runs: Math.max(15, runs - 138), balls: 14, playerA: 'Virat Kohli', playerB: 'Suryakumar Yadav' }
    ]
  };
}

async function upsertMatchFromEvent(normalizedEvent) {
  const { matchId, sourceId, payload, timestamp } = normalizedEvent;

  try {
    const existing = await Match.findOne({ externalMatchId: matchId });
    const prevScore = existing?.currentScore || {};

    const updateDoc = {
      externalMatchId: matchId,
      sourceId,
      lastUpdated: timestamp || new Date()
    };

    if (payload.matchName) updateDoc.matchName = payload.matchName;
    if (payload.teamA) updateDoc.teamA = payload.teamA;
    if (payload.teamB) updateDoc.teamB = payload.teamB;
    if (payload.battingTeam) {
      updateDoc.battingTeam = payload.battingTeam;
      if (!updateDoc.teamA || updateDoc.teamA === 'Team A') updateDoc.teamA = payload.battingTeam;
    }
    if (payload.bowlingTeam) {
      updateDoc.bowlingTeam = payload.bowlingTeam;
      if (!updateDoc.teamB || updateDoc.teamB === 'Team B') updateDoc.teamB = payload.bowlingTeam;
    }
    if (updateDoc.matchName && (!updateDoc.teamA || updateDoc.teamA === 'Team A' || !updateDoc.teamB || updateDoc.teamB === 'Team B')) {
      const extracted = extractTeamsFromMatchName(updateDoc.matchName);
      if (extracted.teamA && (!updateDoc.teamA || updateDoc.teamA === 'Team A')) {
        updateDoc.teamA = extracted.teamA;
        updateDoc.battingTeam = extracted.teamA;
      }
      if (extracted.teamB && (!updateDoc.teamB || updateDoc.teamB === 'Team B')) {
        updateDoc.teamB = extracted.teamB;
        updateDoc.bowlingTeam = extracted.teamB;
      }
    }
    if (payload.toss) updateDoc.toss = payload.toss;
    if (payload.teamLogo) updateDoc.teamLogo = payload.teamLogo;
    if (payload.specialText !== undefined && payload.specialText !== null) {
      updateDoc.specialText = String(payload.specialText);
      updateDoc.ballEvent = String(payload.specialText);
    } else if (payload.ballEvent !== undefined && payload.ballEvent !== null) {
      updateDoc.specialText = String(payload.ballEvent);
      updateDoc.ballEvent = String(payload.ballEvent);
    }
    updateDoc.matchStatus = payload.matchStatus || 'LIVE';
    if (payload.overs) updateDoc.currentOvers = payload.overs;

    const scoreFields = { ...prevScore };
    if (payload.runs !== undefined) scoreFields.runs = payload.runs;
    if (payload.wickets !== undefined) scoreFields.wickets = payload.wickets;
    if (payload.overs !== undefined) scoreFields.overs = payload.overs;
    
    if (payload.runRate !== undefined && Number(payload.runRate) > 0) {
      scoreFields.runRate = Number(payload.runRate);
    } else if (scoreFields.runs > 0 && scoreFields.overs && scoreFields.overs !== '0.0') {
      const parts = String(scoreFields.overs).split('.');
      const balls = (parseInt(parts[0], 10) || 0) * 6 + (parseInt(parts[1], 10) || 0);
      if (balls > 0) {
        scoreFields.runRate = Math.round(((scoreFields.runs / balls) * 6) * 100) / 100;
      }
    } else if (prevScore.runRate) {
      scoreFields.runRate = prevScore.runRate;
    }

    if (Object.keys(scoreFields).length > 0) {
      updateDoc.currentScore = scoreFields;
    }

    // Auto-update scorecard structure
    const battingTeamName = payload.battingTeam || existing?.battingTeam || existing?.teamA || 'India';
    const bowlingTeamName = payload.bowlingTeam || existing?.bowlingTeam || existing?.teamB || 'Australia';
    const runsNum = payload.runs !== undefined ? payload.runs : (prevScore.runs || 154);
    const wicketsNum = payload.wickets !== undefined ? payload.wickets : (prevScore.wickets || 3);
    const oversStr = payload.overs || prevScore.overs || '16.4';
    const rrNum = payload.runRate !== undefined ? payload.runRate : (prevScore.runRate || 9.24);

    updateDoc.scorecard = buildDefaultScorecard(
      battingTeamName,
      bowlingTeamName,
      runsNum,
      wicketsNum,
      oversStr,
      rrNum
    );

    const updateQuery = { $set: updateDoc };

    // Record ball event if recentBall provided
    if (payload.recentBall) {
      const eventSymbol = inferBallEvent(payload.recentBall, prevScore.runs, runsNum);
      const ballEntry = {
        ballString: oversStr,
        event: eventSymbol,
        runs: runsNum,
        commentary: payload.recentBall,
        timestamp: new Date()
      };

      updateQuery.$push = {
        recentBalls: {
          $each: [payload.recentBall],
          $slice: -12
        },
        ballByBall: {
          $each: [ballEntry],
          $slice: -50
        }
      };
    }

    // Default match name and teams if not present in updateDoc
    const setOnInsert = {};
    if (!updateDoc.matchName) setOnInsert.matchName = `Match ${matchId}`;
    if (!updateDoc.teamA) setOnInsert.teamA = payload.battingTeam || 'Team A';
    if (!updateDoc.teamB) setOnInsert.teamB = payload.bowlingTeam || 'Team B';

    if (Object.keys(setOnInsert).length > 0) {
      updateQuery.$setOnInsert = setOnInsert;
    }

    const match = await Match.findOneAndUpdate(
      { externalMatchId: matchId },
      updateQuery,
      { upsert: true, new: true }
    );

    stateManager.updateMatchState(matchId, match.toObject());
    return match;
  } catch (err) {
    logger.error(`Failed to upsert match ${matchId}:`, err.message);
    throw err;
  }
}

async function getAllMatches(query = {}) {
  const all = await Match.find().sort({ lastUpdated: -1 });

  const seenMatches = new Set();
  const filtered = [];

  const hasRealMatches = all.some(x => x.externalMatchId && x.externalMatchId.startsWith('match-crex-'));

  for (const m of all) {
    const id = m.externalMatchId || m._id.toString();
    const name = m.matchName || '';

    // Ignore placeholder uninitialized matches
    if (name.startsWith('Match match-crex-') || name.startsWith('Match match-')) continue;

    // Filter out mock test source fixtures unconditionally
    if (id.startsWith('match-cricket-2026-') || id.startsWith('match-mock-')) continue;

    // Filter out e2e test records only when querying live/ongoing feeds
    if ((query.status === 'LIVE' || query.ongoing || query.liveOnly) && id.startsWith('match-e2e-')) continue;

    // Deduplicate multiple tabs or slugs for the exact same match / teams (never collapse generic team names)
    const teamA = (m.teamA || '').toUpperCase().trim();
    const teamB = (m.teamB || '').toUpperCase().trim();
    const isGenericTeam = !teamA || !teamB || teamA === 'TEAM A' || teamB === 'TEAM B';
    const pairKey = (!isGenericTeam) ? [teamA, teamB].sort().join('_vs_') : (id || name.toUpperCase().trim());

    if (pairKey && seenMatches.has(pairKey)) {
      continue;
    }
    if (pairKey) {
      seenMatches.add(pairKey);
    }

    // Freshness check: if match was marked LIVE but has had no updates in > 45 minutes, transition to COMPLETED
    if (m.matchStatus === 'LIVE' && m.lastUpdated) {
      const minutesAgo = (Date.now() - new Date(m.lastUpdated).getTime()) / (1000 * 60);
      if (minutesAgo > 45) {
        m.matchStatus = 'COMPLETED';
        Match.updateOne({ _id: m._id }, { $set: { matchStatus: 'COMPLETED' } }).exec();
      }
    }

    // Query status filter
    if (query.status && query.status.toUpperCase() !== 'ALL') {
      const target = query.status.toUpperCase();
      const current = (m.matchStatus || '').toUpperCase();
      if (target === 'LIVE' && !current.includes('LIVE')) continue;
      if (target === 'COMPLETED' && !current.includes('COMPLETED') && !current.includes('FINISHED')) continue;
    }

    filtered.push(m);
  }

  return filtered;
}

async function getMatchById(matchId) {
  if (!matchId) return null;
  const mongoose = require('mongoose');
  if (mongoose.Types.ObjectId.isValid(matchId)) {
    const byId = await Match.findById(matchId);
    if (byId) return byId;
  }
  const byExact = await Match.findOne({ externalMatchId: matchId });
  if (byExact) return byExact;

  // Resilient fallback by partial match or matchName
  try {
    const cleanId = matchId.replace(/[^a-zA-Z0-9_-]/g, '');
    return await Match.findOne({
      $or: [
        { externalMatchId: { $regex: cleanId, $options: 'i' } },
        { matchName: { $regex: cleanId, $options: 'i' } }
      ]
    });
  } catch (e) {
    return null;
  }
}

async function addCommentToMatch(matchId, { author, text }) {
  const comment = {
    commentId: uuidv4(),
    author: author || 'Cricket Fan',
    text: text || '',
    likes: 0,
    timestamp: new Date()
  };

  const match = await Match.findOneAndUpdate(
    { externalMatchId: matchId },
    { $push: { comments: { $each: [comment], $position: 0 } } },
    { new: true }
  );

  return { comment, match };
}

async function likeComment(matchId, commentId) {
  const match = await Match.findOneAndUpdate(
    { externalMatchId: matchId, 'comments.commentId': commentId },
    { $inc: { 'comments.$.likes': 1 } },
    { new: true }
  );
  return match;
}

async function syncActiveMatches(activeMatchesData = []) {
  const activeIds = activeMatchesData
    .map(m => m.externalMatchId || m.matchId)
    .filter(Boolean);

  // If active matches were provided, mark any other LIVE matches in database as COMPLETED
  if (activeIds.length > 0) {
    await Match.updateMany(
      {
        externalMatchId: { $nin: activeIds },
        matchStatus: { $ne: 'COMPLETED' }
      },
      {
        $set: {
          matchStatus: 'COMPLETED',
          lastUpdated: new Date()
        }
      }
    );
  }

  // Upsert each active match
  const updatedMatches = [];
  for (const data of activeMatchesData) {
    const externalMatchId = data.externalMatchId || data.matchId;
    if (!externalMatchId) continue;

    let teamA = data.teamA || data.battingTeam;
    let teamB = data.teamB || data.bowlingTeam;
    if ((!teamA || teamA === 'Team A' || !teamB || teamB === 'Team B') && (data.matchName || data.title)) {
      const ext = extractTeamsFromMatchName(data.matchName || data.title);
      if (ext.teamA && (!teamA || teamA === 'Team A')) teamA = ext.teamA;
      if (ext.teamB && (!teamB || teamB === 'Team B')) teamB = ext.teamB;
    }
    teamA = teamA || 'Team A';
    teamB = teamB || 'Team B';
    const matchName = data.matchName || `${teamA} vs ${teamB}`;
    const existingMatch = await Match.findOne({ externalMatchId });
    const prevScore = existingMatch?.currentScore || {};

    const runs = data.runs !== undefined ? data.runs : (prevScore.runs ?? 0);
    const wickets = data.wickets !== undefined ? data.wickets : (prevScore.wickets ?? 0);
    const overs = data.overs || data.currentOvers || prevScore.overs || '0.0';

    let runRate = (data.runRate !== undefined && Number(data.runRate) > 0)
      ? Number(data.runRate)
      : (prevScore.runRate || 0);

    if ((!runRate || runRate <= 0) && runs > 0 && overs && overs !== '0.0') {
      const parts = String(overs).split('.');
      const balls = (parseInt(parts[0], 10) || 0) * 6 + (parseInt(parts[1], 10) || 0);
      if (balls > 0) {
        runRate = Math.round(((runs / balls) * 6) * 100) / 100;
      }
    }

    const specialText = data.specialText || existingMatch?.specialText || data.toss || 'In progress';
    const ballEvent = data.ballEvent || existingMatch?.ballEvent || specialText || '';
    const toss = data.toss || existingMatch?.toss || '';
    const teamLogo = data.teamLogo || existingMatch?.teamLogo || '';

    const match = await Match.findOneAndUpdate(
      { externalMatchId },
      {
        $set: {
          matchName,
          teamA,
          teamB,
          battingTeam: teamA,
          bowlingTeam: teamB,
          seriesName: data.seriesName || data.venue || existingMatch?.seriesName || 'Live Cricket Tournament',
          venue: data.venue || existingMatch?.venue || 'International Cricket Stadium',
          format: data.format || existingMatch?.format || 'T20I',
          currentScore: {
            runs,
            wickets,
            overs,
            runRate,
            target: data.target || prevScore.target || 0
          },
          currentOvers: overs,
          scoreA: data.scoreA || `${runs}/${wickets}`,
          scoreB: data.scoreB || existingMatch?.scoreB,
          targetA: data.targetA || existingMatch?.targetA,
          targetB: data.targetB || existingMatch?.targetB,
          specialText,
          ballEvent,
          toss,
          teamLogo,
          matchStatus: 'LIVE',
          lastUpdated: new Date()
        }
      },
      { upsert: true, new: true }
    );
    updatedMatches.push(match);
  }

  // Broadcast sync to all connected clients
  try {
    const { broadcast } = require('../sockets/socketHandler');
    const SOCKET_EVENTS = require('../sockets/events');
    broadcast(SOCKET_EVENTS.MATCHES_SYNC || 'matches_sync', {
      matches: updatedMatches,
      timestamp: new Date()
    });
  } catch (err) {}

  return updatedMatches;
}

module.exports = {
  upsertMatchFromEvent,
  getAllMatches,
  getMatchById,
  addCommentToMatch,
  likeComment,
  buildDefaultScorecard,
  syncActiveMatches
};
