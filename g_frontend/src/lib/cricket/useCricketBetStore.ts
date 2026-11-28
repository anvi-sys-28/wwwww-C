import { create } from 'zustand';
import { CricketApiError, placeBet, syncCasinoBalance } from './api';
import type { AcceptOddsChange, OddsBoard, PublicBet } from './types';

export interface SlipSelection {
  key: string; // `${marketId}:${outcome}`
  matchId: string;
  marketId: string;
  marketName: string;
  outcome: string;
  label: string;
  odds: number; // latest price on the board
  oddsMove: 'up' | 'down' | null; // direction of the last change while in the slip
  suspended: boolean;
  closed: boolean; // market settled / voided while in the slip
  stake: string; // raw input so the field can be empty while typing
  idempotencyKey: string;
  error: string | null;
}

interface PlaceResult {
  placed: PublicBet[];
  failed: number;
}

interface CricketBetState {
  selections: SlipSelection[];
  isOpen: boolean;
  view: 'slip' | 'mybets';
  acceptOddsChange: AcceptOddsChange;
  placing: boolean;
  lastPlacedAt: number;
  betsVersion: number; // bumped when the user's bets may have changed (placed / settled)

  toggleSelection: (s: Omit<SlipSelection, 'key' | 'oddsMove' | 'stake' | 'idempotencyKey' | 'error' | 'closed'>) => void;
  removeSelection: (key: string) => void;
  setStake: (key: string, stake: string) => void;
  setAllStakes: (stake: string) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  setView: (view: 'slip' | 'mybets') => void;
  setAcceptOddsChange: (mode: AcceptOddsChange) => void;
  syncBoard: (board: OddsBoard) => void;
  hydrate: () => void;
  bumpBets: () => void;
  placeAll: () => Promise<PlaceResult>;
}

const STORAGE_KEY = 'cricket_betslip_v1';

function newKey(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  }
}

function persist(state: Pick<CricketBetState, 'selections' | 'acceptOddsChange'>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ selections: state.selections, acceptOddsChange: state.acceptOddsChange }));
  } catch {}
}

function restore(): Pick<CricketBetState, 'selections' | 'acceptOddsChange'> {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      selections: Array.isArray(raw.selections) ? raw.selections : [],
      acceptOddsChange: raw.acceptOddsChange === 'NONE' || raw.acceptOddsChange === 'ANY' ? raw.acceptOddsChange : 'HIGHER',
    };
  } catch {
    return { selections: [], acceptOddsChange: 'HIGHER' };
  }
}

export const MAX_SELECTIONS = 10;

export const useCricketBetStore = create<CricketBetState>((set, get) => {
  const update = (partial: Partial<CricketBetState>) => {
    set(partial);
    persist(get());
  };

  return {
    // Restored from localStorage in hydrate() after mount, so SSR and first client render match.
    selections: [],
    acceptOddsChange: 'HIGHER',
    isOpen: false,
    view: 'slip',
    placing: false,
    lastPlacedAt: 0,
    betsVersion: 0,

    toggleSelection: (s) => {
      const key = `${s.marketId}:${s.outcome}`;
      const { selections } = get();
      if (selections.some((x) => x.key === key)) {
        update({ selections: selections.filter((x) => x.key !== key) });
        return;
      }
      if (selections.length >= MAX_SELECTIONS) return;
      // Singles only: picking the other side of the same market replaces the first pick.
      const others = selections.filter((x) => x.marketId !== s.marketId);
      update({
        selections: [
          ...others,
          { ...s, key, oddsMove: null, stake: '', idempotencyKey: newKey(), error: null, closed: false },
        ],
        isOpen: true,
        view: 'slip',
      });
    },

    removeSelection: (key) => update({ selections: get().selections.filter((x) => x.key !== key) }),

    setStake: (key, stake) =>
      update({
        selections: get().selections.map((x) => (x.key === key ? { ...x, stake: stake.replace(/[^\d]/g, '').slice(0, 7), error: null } : x)),
      }),

    setAllStakes: (stake) =>
      update({ selections: get().selections.map((x) => (x.closed ? x : { ...x, stake, error: null })) }),

    hydrate: () => {
      if (get().selections.length === 0) set(restore());
    },

    bumpBets: () => set({ betsVersion: get().betsVersion + 1 }),

    clear: () => update({ selections: [] }),
    setOpen: (isOpen) => set({ isOpen }),
    setView: (view) => set({ view, isOpen: true }),
    setAcceptOddsChange: (acceptOddsChange) => update({ acceptOddsChange }),

    // Keep slip prices / suspension in step with the live board.
    syncBoard: (board) => {
      const byKey = new Map<string, { odds: number; suspended: boolean; closed: boolean }>();
      for (const m of board.markets) {
        for (const sel of m.selections) {
          byKey.set(`${m.id}:${sel.outcome}`, {
            odds: sel.decimalOdds,
            suspended: sel.suspended || m.status !== 'ACTIVE',
            closed: m.status === 'SETTLED' || m.status === 'VOID',
          });
        }
      }
      let changed = false;
      const next = get().selections.map((x) => {
        if (x.matchId !== board.matchId) return x;
        const live = byKey.get(x.key);
        if (!live) return x;
        if (live.odds === x.odds && live.suspended === x.suspended && live.closed === x.closed) return x;
        changed = true;
        return {
          ...x,
          oddsMove: live.odds > x.odds ? 'up' : live.odds < x.odds ? 'down' : x.oddsMove,
          odds: live.odds,
          suspended: live.suspended,
          closed: live.closed,
          // A "suspended" rejection is moot once the market reopens.
          error: x.suspended && !live.suspended ? null : x.error,
        } as SlipSelection;
      });
      if (changed) update({ selections: next });
    },

    // Singles are placed one by one; each carries its own idempotency key so a retry
    // after a network error can never place the same bet twice.
    placeAll: async () => {
      const { acceptOddsChange } = get();
      const toPlace = get().selections.filter((x) => !x.closed && !x.suspended && Number(x.stake) > 0);
      if (toPlace.length === 0 || get().placing) return { placed: [], failed: 0 };

      set({ placing: true });
      const placed: PublicBet[] = [];
      let failed = 0;
      for (const sel of toPlace) {
        try {
          const res = await placeBet({
            marketId: sel.marketId,
            outcome: sel.outcome,
            stake: Number(sel.stake),
            expectedOdds: sel.odds,
            acceptOddsChange,
            idempotencyKey: sel.idempotencyKey,
          });
          placed.push(res.bet);
          syncCasinoBalance(res.newBalance);
          set({ selections: get().selections.filter((x) => x.key !== sel.key) });
        } catch (err) {
          failed++;
          const e = err instanceof CricketApiError ? err : null;
          set({
            selections: get().selections.map((x) => {
              if (x.key !== sel.key) return x;
              if (e?.code === 'ODDS_CHANGED' && typeof e.body.currentOdds === 'number') {
                return {
                  ...x,
                  oddsMove: e.body.currentOdds > x.odds ? 'up' : 'down',
                  odds: e.body.currentOdds,
                  error: `Odds moved to ${e.body.currentOdds.toFixed(2)} — review and place again`,
                } as SlipSelection;
              }
              // A definite rejection means nothing was stored: a fresh key is safe for the next try.
              const definite = e && e.status >= 400 && e.status < 500;
              return { ...x, error: e?.message || 'Network error — try again', idempotencyKey: definite ? newKey() : x.idempotencyKey };
            }),
          });
        }
      }
      set({
        placing: false,
        lastPlacedAt: placed.length ? Date.now() : get().lastPlacedAt,
        betsVersion: get().betsVersion + (placed.length ? 1 : 0),
      });
      persist(get());
      if (placed.length && failed === 0) set({ view: 'mybets' });
      return { placed, failed };
    },
  };
});
