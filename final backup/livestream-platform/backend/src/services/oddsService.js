/**
 * Live Dynamic Cricket Odds Engine
 * Calculates 2-way Match Winner decimal odds based on live match state.
 */

class OddsService {
  /**
   * Calculate 2-way Match Winner odds for a given match
   */
  calculateMatchWinnerOdds(match) {
    const teamA = match.teamA || match.battingTeam || 'Team 1';
    const teamB = match.teamB || match.bowlingTeam || 'Team 2';

    const runs = Number(match.runs || 0);
    const wickets = Number(match.wickets || 0);
    const overs = Number(match.overs || 0);
    const target = Number(match.target || 0);
    const runRate = Number(match.runRate || (overs > 0 ? runs / overs : 6.0));

    // Base probability: 50/50
    let teamAProb = 0.50;

    if (target > 0) {
      // 2nd innings chase modeling
      const requiredRuns = Math.max(0, target - runs);
      const remainingOvers = Math.max(0.1, 20.0 - overs);
      const requiredRate = requiredRuns / remainingOvers;

      // Higher RRR and lost wickets drop batting team's probability
      const rateDiff = runRate - requiredRate;
      teamAProb = 0.50 + (rateDiff * 0.04) - (wickets * 0.05);
    } else {
      // 1st innings projection modeling
      // High run rate increases batting team probability; lost wickets decrease it
      teamAProb = 0.50 + ((runRate - 6.5) * 0.035) - ((wickets - 2) * 0.045);
    }

    // Clamp probability between 5% and 95%
    teamAProb = Math.max(0.05, Math.min(0.95, teamAProb));
    const teamBProb = 1.0 - teamAProb;

    // Apply a standard 5% bookmaker overround / margin
    const margin = 0.95;
    const oddsA = Number(Math.max(1.02, Math.min(25.0, (1.0 / teamAProb) * margin)).toFixed(2));
    const oddsB = Number(Math.max(1.02, Math.min(25.0, (1.0 / teamBProb) * margin)).toFixed(2));

    return {
      matchId: match.matchId,
      market: 'MATCH_WINNER',
      outcomes: [
        { id: '1', team: teamA, odds: oddsA },
        { id: '2', team: teamB, odds: oddsB }
      ],
      lastUpdated: new Date()
    };
  }

  /**
   * Deterministic fallback odds for standard / featured match cards
   */
  getDefaultFeaturedOdds() {
    return [
      {
        matchId: 'feat-1',
        title: 'Cricket. National teams. Unofficial Test',
        format: 'Test',
        status: 'BREAK',
        badge: '+42 >',
        team1: { name: 'New Zealand A', score: '36/2 (14.0)', total: '36', flag: '🇳🇿' },
        team2: { name: 'India A', score: '464/5', total: '464', flag: '🇮🇳' },
        odds: [
          { id: '1', label: '1', team: 'New Zealand A', odds: 8.50 },
          { id: '2', label: '2', team: 'India A', odds: 1.08 }
        ]
      },
      {
        matchId: 'feat-2',
        title: 'Cricket. National teams. Test match. 2nd Test',
        format: 'Test',
        status: 'BREAK',
        badge: '+73 >',
        team1: { name: 'Bangladesh', score: '49/2 (14.0)', total: '435', flag: '🇧🇩' },
        team2: { name: 'West Indies', score: '398/6', total: '754', flag: '🌴' },
        odds: [
          { id: '1', label: '1', team: 'Bangladesh', odds: 14.13 },
          { id: '2', label: '2', team: 'West Indies', odds: 1.01 }
        ]
      },
      {
        matchId: 'feat-3',
        title: 'Cricket. National teams. Test match. 1st Test',
        format: 'Test',
        status: 'INNINGS 1',
        badge: '+88 >',
        team1: { name: 'Pakistan', score: '96/2 (19.1)', total: '96', flag: '🇵🇰' },
        team2: { name: 'Sri Lanka', score: '0/0', total: '0', flag: '🇱🇰' },
        odds: [
          { id: '1', label: '1', team: 'Pakistan', odds: 1.61 },
          { id: '2', label: '2', team: 'Sri Lanka', odds: 2.24 }
        ]
      },
      {
        matchId: 'feat-4',
        title: 'Cricket. Youth teams. ACC U-19 Asia Cup',
        format: 'ODI',
        status: 'INNINGS 1',
        badge: '+88 >',
        team1: { name: 'Sri Lanka U-19', score: '0/0', total: '0', flag: '🇱🇰' },
        team2: { name: 'Afghanistan U-19', score: '72/1 (16.0)', total: '72', flag: '🇦🇫' },
        odds: [
          { id: '1', label: '1', team: 'Sri Lanka U-19', odds: 2.52 },
          { id: '2', label: '2', team: 'Afghanistan U-19', odds: 1.48 }
        ]
      }
    ];
  }
}

module.exports = new OddsService();
