/**
 * matchFilters.js - Shared filter & deduplication utilities for XY CRICKET
 */

export function isValidMatch(m) {
  if (!m) return false;
  const id = m.externalMatchId || m.matchId || m._id || '';
  if (id.startsWith('match-e2e-') || id.startsWith('match-cricket-2026-') || id.startsWith('match-mock-')) {
    return false;
  }

  const name = m.matchName || '';
  if (name.startsWith('Match match-crex-') || name.startsWith('Match match-')) {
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

export function deduplicateMatches(matchesList = []) {
  const seen = new Map();
  for (const m of matchesList) {
    const teamA = (m.teamA || m.battingTeam || '').toUpperCase().trim();
    const teamB = (m.teamB || m.bowlingTeam || '').toUpperCase().trim();
    const name = (m.matchName || '').toUpperCase().trim();
    const key = (teamA && teamB) ? [teamA, teamB].sort().join('_vs_') : name;

    if (!seen.has(key)) {
      seen.set(key, m);
    } else {
      const existing = seen.get(key);
      const existingTime = existing.lastUpdated ? new Date(existing.lastUpdated).getTime() : 0;
      const newTime = m.lastUpdated ? new Date(m.lastUpdated).getTime() : 0;
      if (newTime > existingTime) {
        seen.set(key, m);
      }
    }
  }
  return Array.from(seen.values());
}
