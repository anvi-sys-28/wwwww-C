import type { Match, MatchState, BallEvent } from '../types/models.js';
import type { BallSnapshot, BettableFormat, BettingSnapshot, InningsSnapshot, Side } from './types.js';

const BALLS_PER_INNINGS: Record<BettableFormat, number> = { T20: 120, ODI: 300 };

export function isBettableFormat(format: string): format is BettableFormat {
  return format === 'T20' || format === 'ODI';
}

/** "17.3" overs => 105 legal balls. */
export function oversToBalls(overs: number): number {
  if (!Number.isFinite(overs) || overs <= 0) return 0;
  const whole = Math.floor(overs);
  const part = Math.round((overs - whole) * 10);
  return whole * 6 + Math.min(part, 5);
}

function sideForTeamId(match: Match, teamId: string | undefined | null): Side | null {
  if (!teamId) return null;
  const id = teamId.toLowerCase();
  if (id === match.teamA.id.toLowerCase() || id === match.teamA.code.toLowerCase()) return 'TEAM_A';
  if (id === match.teamB.id.toLowerCase() || id === match.teamB.code.toLowerCase()) return 'TEAM_B';
  return null;
}

function sideForName(match: Match, text: string | undefined | null): Side | null {
  if (!text) return null;
  const t = text.toLowerCase();
  const a = match.teamA.name.toLowerCase();
  const b = match.teamB.name.toLowerCase();
  // Longer name first so "India Women" never matches plain "India".
  const ordered: Array<[string, Side]> = a.length >= b.length ? [[a, 'TEAM_A'], [b, 'TEAM_B']] : [[b, 'TEAM_B'], [a, 'TEAM_A']];
  for (const [name, side] of ordered) {
    if (name && t.includes(name)) return side;
  }
  return null;
}

/**
 * Winner of a completed match. Prefers the provider's winner id; falls back to
 * "<Team> won by ..." in the status text. Returns null for ties / no result.
 */
function resolveWinner(match: Match): Side | null {
  const byId = sideForTeamId(match, match.winnerId);
  if (byId) return byId;
  const text = match.resultText || match.statusText || '';
  const m = text.match(/^(.*?)\s+won\b/i);
  return m ? sideForName(match, m[1]) : null;
}

function resolveToss(match: Match): Side | null {
  if (!match.toss) return null;
  return sideForTeamId(match, match.toss.winnerId) ?? sideForName(match, match.toss.text);
}

function markCompletion(innings: InningsSnapshot[], status: BettingSnapshot['status'], ballsPerInnings: number): void {
  innings.forEach((inn, idx) => {
    const isLast = idx === innings.length - 1;
    const chaseDone =
      inn.inningsNumber === 2 && innings[0] !== undefined && inn.runs > innings[0].runs && innings[0].isComplete;
    inn.isComplete =
      inn.isComplete ||
      !isLast ||
      status === 'completed' ||
      inn.wickets >= 10 ||
      inn.balls >= ballsPerInnings ||
      chaseDone;
  });
}

/** From the light CricketData `currentMatches` summary (innings totals only, no ball-by-ball). */
export function snapshotFromMatch(match: Match, fetchedAt: number, source: string): BettingSnapshot | null {
  if (!isBettableFormat(match.format)) return null;
  const ballsPerInnings = BALLS_PER_INNINGS[match.format];

  const innings: InningsSnapshot[] = (match.scores ?? []).map((s, idx) => ({
    inningsNumber: idx + 1,
    battingSide: sideForName(match, s.inning),
    runs: Number(s.r) || 0,
    wickets: Number(s.w) || 0,
    balls: oversToBalls(Number(s.o) || 0),
    isComplete: false,
  }));
  // Second innings side is implied by the first when only one name matched.
  if (innings.length === 2) {
    const [i1, i2] = innings;
    if (i1.battingSide && !i2.battingSide) i2.battingSide = i1.battingSide === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
    if (i2.battingSide && !i1.battingSide) i1.battingSide = i2.battingSide === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
  }
  markCompletion(innings, match.status, ballsPerInnings);

  const winner = match.status === 'completed' ? resolveWinner(match) : null;
  const resultText = `${match.statusText ?? ''} ${match.resultText ?? ''}`;
  const noResult =
    match.status === 'abandoned' ||
    (match.status === 'completed' && !winner && /\b(tied?|no result|abandoned|drawn?|cancelled)\b/i.test(resultText));

  return {
    matchId: match.id,
    status: match.status,
    format: match.format,
    ballsPerInnings,
    startTime: new Date(match.startTime).getTime() || fetchedAt,
    teamA: { id: match.teamA.id, name: match.teamA.name, code: match.teamA.code },
    teamB: { id: match.teamB.id, name: match.teamB.name, code: match.teamB.code },
    city: match.city || '',
    venue: match.venue || '',
    tossWinner: resolveToss(match),
    winner,
    noResult,
    innings,
    balls: null,
    source,
    fetchedAt,
  };
}

function isLegal(ball: BallEvent): boolean {
  return ball.extrasType !== 'wide' && ball.extrasType !== 'noBall';
}

/** From a full provider snapshot (mock / ball-by-ball feeds). */
export function snapshotFromMatchState(state: MatchState, fetchedAt: number, source: string): BettingSnapshot | null {
  const base = snapshotFromMatch(state.match, fetchedAt, source);
  if (!base) return null;

  const innings: InningsSnapshot[] = state.innings
    .slice()
    .sort((a, b) => a.inningsNumber - b.inningsNumber)
    .map((inn) => ({
      inningsNumber: inn.inningsNumber,
      battingSide: sideForTeamId(state.match, inn.battingTeamId),
      runs: inn.runs,
      wickets: inn.wickets,
      balls: inn.balls,
      isComplete: inn.isCompleted,
    }));
  markCompletion(innings, state.match.status, base.ballsPerInnings);

  // Merge every ball we can see (this over + last few overs + recent), deduped by id.
  const seen = new Map<string, BallEvent>();
  for (const b of [...(state.lastOvers ?? []).flatMap((o) => o.balls), ...(state.recentBalls ?? []), ...(state.thisOver ?? [])]) {
    seen.set(b.ballId, b);
  }
  const currentInnings = state.currentInnings?.inningsNumber ?? innings.length;
  const balls: BallSnapshot[] = Array.from(seen.values())
    .sort((a, b) => a.sequence - b.sequence)
    .map((b) => {
      const fromId = /(\d+)$/.exec(b.inningsId ?? '');
      return {
        inningsNumber: fromId ? Number(fromId[1]) : currentInnings,
        over: b.over,
        legal: isLegal(b),
        runs: b.totalRuns,
      };
    });

  return { ...base, innings, balls };
}
