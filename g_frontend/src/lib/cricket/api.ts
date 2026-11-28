import { useGameStore } from '@/lib/shared/useGameStore';
import type { AcceptOddsChange, BetsResponse, OddsBoard, PublicBet } from './types';

// SSE goes straight to the backend (Next's rewrite proxy can buffer event streams).
export const REALTIME_URL = (process.env.NEXT_PUBLIC_REALTIME_URL || '').replace(/\/$/, '');

export class CricketApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly body: Record<string, any> = {}
  ) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
  let body: any = {};
  try {
    body = await res.json();
  } catch {}
  if (!res.ok || body.success === false) {
    throw new CricketApiError(body.error || 'NETWORK', body.message || `Request failed (${res.status})`, res.status, body);
  }
  return body as T;
}

export function fetchBoard(matchId: string): Promise<OddsBoard> {
  return request<OddsBoard>(`/api/cricket/matches/${encodeURIComponent(matchId)}/markets`);
}

// Bets and balances are always the session user's: the server reads identity from the cookie.
export function fetchMyBets(opts: { matchId?: string; limit?: number } = {}): Promise<BetsResponse> {
  const q = new URLSearchParams({ limit: String(opts.limit ?? 30) });
  if (opts.matchId) q.set('matchId', opts.matchId);
  return request<BetsResponse>(`/api/cricket/bets?${q}`);
}

export function placeBet(body: {
  marketId: string;
  outcome: string;
  stake: number;
  expectedOdds: number;
  acceptOddsChange: AcceptOddsChange;
  idempotencyKey: string;
}): Promise<{ bet: PublicBet; newBalance: number; duplicate: boolean }> {
  return request(`/api/cricket/bets`, { method: 'POST', body: JSON.stringify(body) });
}

/** The logged-in casino user per the server session (same identity the casino games use), or null. */
export async function fetchSessionUserId(): Promise<string | null> {
  try {
    const res = await fetch('/api/casino/auth', { cache: 'no-store' });
    if (!res.ok) return null;
    const body = await res.json();
    return typeof body?.user?.userId === 'string' ? body.user.userId : null;
  } catch {
    return null;
  }
}

/** Push a server-confirmed balance into the shared casino balance (header, tab bar, games). */
export function syncCasinoBalance(coins: number): void {
  useGameStore.getState().resetBalance(coins);
  try {
    window.dispatchEvent(new Event('playin_auth_changed'));
  } catch {}
}
