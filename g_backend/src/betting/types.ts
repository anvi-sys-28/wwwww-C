export type Side = 'TEAM_A' | 'TEAM_B';

export type MarketType = 'MATCH_WINNER' | 'TOSS_WINNER' | 'INNINGS_RUNS' | 'OVER_RUNS';
export type MarketStatus = 'ACTIVE' | 'SUSPENDED' | 'SETTLED' | 'VOID';
export type BetStatus = 'PENDING' | 'WON' | 'LOST' | 'VOID';

export type SuspendReason =
  | 'FEED_STALE'
  | 'EVENT_COOLDOWN'
  | 'DATA_UNAVAILABLE'
  | 'OVER_STARTING'
  | 'OVER_IN_PROGRESS'
  | 'AWAITING_RESULT'
  | 'RESULT_IMMINENT'
  | 'PREMATCH_CLOSED'
  | 'INNINGS_BREAK'
  | 'MANUAL';

/** Formats we can price. Tests (draws) and T10/Hundred (ambiguous ball counts) are excluded. */
export type BettableFormat = 'T20' | 'ODI';

export interface BallSnapshot {
  inningsNumber: number;
  over: number; // 0-indexed over number
  legal: boolean; // false for wides / no-balls
  runs: number; // total runs off the delivery, extras included
}

export interface InningsSnapshot {
  inningsNumber: number;
  battingSide: Side | null;
  runs: number;
  wickets: number;
  balls: number; // legal balls bowled
  isComplete: boolean;
}

/**
 * Provider-agnostic view of a match: everything the odds engine and settlement
 * need, and nothing else.
 */
export interface BettingSnapshot {
  matchId: string;
  status: 'upcoming' | 'live' | 'completed' | 'abandoned';
  format: BettableFormat;
  ballsPerInnings: number;
  startTime: number;
  teamA: { id: string; name: string; code: string };
  teamB: { id: string; name: string; code: string };
  city: string;
  venue: string;
  tossWinner: Side | null;
  winner: Side | null; // only set once the match is completed with a winner
  noResult: boolean; // tie / no result / abandoned — match markets are voided
  innings: InningsSnapshot[];
  // Ball-by-ball for recent overs, when the provider supplies it. Over markets
  // are only offered when this is non-null.
  balls: BallSnapshot[] | null;
  source: string;
  fetchedAt: number;
}

export interface OutcomeSpec {
  outcome: string;
  label: string;
}

export interface MarketSpec {
  marketKey: string;
  marketType: MarketType;
  name: string;
  description?: string;
  inningsNumber?: number;
  overNumber?: number;
  targetValue?: number;
  sortOrder: number;
  outcomes: OutcomeSpec[];
}

export type MarketEvaluation =
  | { action: 'OPEN'; probs: Record<string, number> }
  | { action: 'SUSPEND'; reason: SuspendReason; probs?: Record<string, number> }
  | { action: 'SETTLE'; winningOutcome: string; note: string }
  | { action: 'VOID'; note: string };

/** Shape published to clients (REST + SSE). */
export interface PublicSelection {
  oddsId: string;
  outcome: string;
  label: string;
  decimalOdds: number;
  previousOdds: number | null;
  suspended: boolean;
}

export interface PublicMarket {
  id: string;
  marketKey: string;
  marketType: MarketType;
  name: string;
  description: string | null;
  status: MarketStatus;
  suspendReason: string | null;
  inPlay: boolean;
  targetValue: number | null;
  sortOrder: number;
  winningOutcome: string | null;
  selections: PublicSelection[];
}

export interface FeedStatus {
  matchId: string;
  status: BettingSnapshot['status'];
  fetchedAt: number;
  stale: boolean;
  cooldownUntil: number;
}

export interface OddsBoard {
  matchId: string;
  generatedAt: number;
  feed: FeedStatus | null;
  markets: PublicMarket[];
}
