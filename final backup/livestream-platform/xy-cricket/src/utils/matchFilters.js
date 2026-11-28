/**
 * matchFilters.js - Shared filter, deduplication & stable positioning utilities for XY CRICKET
 */

export function isValidMatch(m) {
  if (!m) return false;
  const id = m.externalMatchId || m.matchId || m._id || '';
  if (id.startsWith('match-e2e-') || id.startsWith('match-cricket-2026-') || id.startsWith('match-mock-')) {
    return false;
  }

  return true;
}

export function isOngoingLiveMatch(m) {
  if (!isValidMatch(m)) return false;

  const status = (m.status || m.matchStatus || '').toUpperCase();
  const isLive = status === 'LIVE' || status.includes('LIVE') || status.includes('INNINGS') || status.includes('IN_PROGRESS');
  if (!isLive) return false;

  // Exclude completed games
  const result = (m.result || '').toLowerCase();
  const specialText = (m.specialText || m.special_text || '').toLowerCase();
  if (
    result.includes('won by') || result.includes('won') || result.includes('match tied') || result.includes('no result') || result.includes('match drawn') ||
    specialText.includes('won by') || specialText.includes('won') || specialText.includes('match drawn')
  ) {
    return false;
  }

  // Freshness check: ongoing live matches must have been active recently (within 45 minutes)
  if (m.lastUpdated) {
    const diffMinutes = (Date.now() - new Date(m.lastUpdated).getTime()) / (1000 * 60);
    if (diffMinutes > 45) return false;
  }

  return true;
}

/**
 * Stable, deterministic crex.com-style sorter.
 * Ensures match cards remain strictly anchored in one position and NEVER fluctuate, swap, or shuffle!
 */
export function sortMatchesDeterministically(matchesList = []) {
  return [...matchesList].sort((a, b) => {
    // 1. First prioritize active live matches over scheduled/finished
    const statusA = (a.status || a.matchStatus || '').toUpperCase().includes('LIVE') ? 0 : 1;
    const statusB = (b.status || b.matchStatus || '').toUpperCase().includes('LIVE') ? 0 : 1;
    if (statusA !== statusB) return statusA - statusB;

    // 2. Canonical, immutable key based on match ID or team matchup
    const teamA1 = (a.teamA || a.battingTeam || a.teams?.teamA?.name || '').toUpperCase().trim();
    const teamB1 = (a.teamB || a.bowlingTeam || a.teams?.teamB?.name || '').toUpperCase().trim();
    const teamA2 = (b.teamA || b.battingTeam || b.teams?.teamA?.name || '').toUpperCase().trim();
    const teamB2 = (b.teamB || b.bowlingTeam || b.teams?.teamB?.name || '').toUpperCase().trim();

    const matchKeyA = [teamA1, teamB1].sort().join('_vs_') || a.externalMatchId || a.matchId || a._id || '';
    const matchKeyB = [teamA2, teamB2].sort().join('_vs_') || b.externalMatchId || b.matchId || b._id || '';

    return matchKeyA.localeCompare(matchKeyB);
  });
}

export function deduplicateMatches(matchesList = []) {
  const seen = new Map();
  for (const m of matchesList) {
    const teamA = (m.teamA || m.battingTeam || '').toUpperCase().trim();
    const teamB = (m.teamB || m.bowlingTeam || '').toUpperCase().trim();
    const id = m.externalMatchId || m.matchId || m._id || '';
    const name = (m.matchName || '').toUpperCase().trim();

    // Only deduplicate by team pair if both teams are distinct non-generic names
    const isGeneric = !teamA || !teamB || teamA === 'TEAM A' || teamB === 'TEAM B';
    const key = (!isGeneric) ? [teamA, teamB].sort().join('_vs_') : (id || name);

    if (!seen.has(key)) {
      seen.set(key, m);
    } else {
      const existing = seen.get(key);
      const existingTime = existing.lastUpdated ? new Date(existing.lastUpdated).getTime() : 0;
      const newTime = m.lastUpdated ? new Date(m.lastUpdated).getTime() : 0;
      if (newTime >= existingTime) {
        seen.set(key, { ...existing, ...m });
      }
    }
  }

  // Return deterministically sorted matches - fixed position guaranteed!
  return sortMatchesDeterministically(Array.from(seen.values()));
}
