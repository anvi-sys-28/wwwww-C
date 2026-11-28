export type BetErrorCode =
  | 'VALIDATION'
  | 'USER_NOT_FOUND'
  | 'USER_SUSPENDED'
  | 'MARKET_NOT_FOUND'
  | 'MARKET_CLOSED'
  | 'MARKET_SUSPENDED'
  | 'ODDS_CHANGED'
  | 'INSUFFICIENT_COINS'
  | 'STAKE_TOO_LOW'
  | 'STAKE_TOO_HIGH'
  | 'MAX_PAYOUT_EXCEEDED'
  | 'LIABILITY_LIMIT'
  | 'UNAUTHORIZED';

export class BetError extends Error {
  constructor(
    public readonly code: BetErrorCode,
    message: string,
    public readonly status: number = 400,
    public readonly details: Record<string, unknown> = {}
  ) {
    super(message);
    this.name = 'BetError';
  }
}
