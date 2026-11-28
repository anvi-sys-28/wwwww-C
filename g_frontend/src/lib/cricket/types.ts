// Mirrors g_backend/src/betting/types.ts (public API shapes).

export type MarketType = 'MATCH_WINNER' | 'TOSS_WINNER' | 'INNINGS_RUNS' | 'OVER_RUNS';
export type MarketStatus = 'ACTIVE' | 'SUSPENDED' | 'SETTLED' | 'VOID';
export type BetStatus = 'PENDING' | 'WON' | 'LOST' | 'VOID';
export type AcceptOddsChange = 'NONE' | 'HIGHER' | 'ANY';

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
  status: 'upcoming' | 'live' | 'completed' | 'abandoned';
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

export interface PublicBet {
  id: string;
  matchId: string;
  matchTitle: string;
  marketId: string;
  marketName: string;
  marketType: MarketType;
  outcome: string;
  outcomeLabel: string;
  stake: number;
  decimalOdds: number;
  potentialPayout: number;
  actualPayout: number;
  status: BetStatus;
  inPlay: boolean;
  winningOutcome: string | null;
  createdAt: string;
  settledAt: string | null;
}

export interface BetsResponse {
  bets: PublicBet[];
  nextCursor: string | null;
  balance: number;
  openBets: { count: number; totalStake: number; potentialPayout: number };
}

export const SUSPEND_REASON_TEXT: Record<string, string> = {
  FEED_STALE: 'Live data delayed',
  EVENT_COOLDOWN: 'Key moment — back shortly',
  DATA_UNAVAILABLE: 'Awaiting data',
  OVER_STARTING: 'Over about to start',
  OVER_IN_PROGRESS: 'Over in progress',
  AWAITING_RESULT: 'Awaiting result',
  RESULT_IMMINENT: 'Result imminent',
  PREMATCH_CLOSED: 'Closed for start of play',
  INNINGS_BREAK: 'Innings break',
  MANUAL: 'Suspended by trader',
};
