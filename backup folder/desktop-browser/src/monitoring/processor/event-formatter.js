const { v4: uuidv4 } = require('uuid');

function formatScoreEvent({
  sourceId,
  matchId,
  extractedFields = {},
  sequenceNumber = 1
}) {
  const parseNum = (val) => {
    if (val === null || val === undefined) return null;
    const n = parseInt(val, 10);
    return isNaN(n) ? null : n;
  };

  const parseFloatNum = (val) => {
    if (val === null || val === undefined) return null;
    const f = parseFloat(val);
    return isNaN(f) ? null : Math.round(f * 100) / 100;
  };

  const cleanData = {
    matchName: extractedFields.match_name !== undefined ? extractedFields.match_name : (extractedFields.matchName !== undefined ? extractedFields.matchName : null),
    battingTeam: extractedFields.batting_team !== undefined ? extractedFields.batting_team : (extractedFields.battingTeam !== undefined ? extractedFields.battingTeam : null),
    bowlingTeam: extractedFields.bowling_team !== undefined ? extractedFields.bowling_team : (extractedFields.bowlingTeam !== undefined ? extractedFields.bowlingTeam : null),
    runs: parseNum(extractedFields.runs),
    wickets: parseNum(extractedFields.wickets),
    overs: extractedFields.overs !== undefined && extractedFields.overs !== null ? String(extractedFields.overs).trim() : null,
    runRate: parseFloatNum(extractedFields.run_rate !== undefined ? extractedFields.run_rate : extractedFields.runRate),
    matchStatus: extractedFields.match_status !== undefined && extractedFields.match_status !== null ? String(extractedFields.match_status).trim() : (extractedFields.matchStatus || null),
    specialText: extractedFields.special_text !== undefined && extractedFields.special_text !== null ? String(extractedFields.special_text).trim() : (extractedFields.specialText !== undefined && extractedFields.specialText !== null ? String(extractedFields.specialText).trim() : (extractedFields.ball_event || extractedFields.ballEvent || null)),
    ballEvent: extractedFields.special_text !== undefined && extractedFields.special_text !== null ? String(extractedFields.special_text).trim() : (extractedFields.ball_event || extractedFields.ballEvent || null),
    toss: extractedFields.toss !== undefined && extractedFields.toss !== null ? String(extractedFields.toss).trim() : null,
    teamLogo: extractedFields.team_logo || extractedFields.teamLogo || null
  };

  if (extractedFields.recent_ball || extractedFields.recentBall) {
    cleanData.recentBall = extractedFields.recent_ball || extractedFields.recentBall;
  }

  return {
    eventId: uuidv4(),
    source: sourceId || 'livestream-browser',
    sourceId: sourceId || 'livestream-browser',
    eventType: 'score_update',
    matchId: matchId || 'match-001',
    sequenceNumber,
    timestamp: new Date().toISOString(),
    data: cleanData
  };
}

module.exports = { formatScoreEvent };
