'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { REALTIME_URL, fetchBoard } from './api';
import { useCricketBetStore } from './useCricketBetStore';
import type { OddsBoard } from './types';

export type OddsFlash = 'up' | 'down';
export type OddsConnection = 'connecting' | 'live' | 'polling';

const FLASH_MS = 1400;
const POLL_MS = 8000;
const SSE_FAILURES_BEFORE_POLLING = 3;

/**
 * Live odds board for a match. Subscribes to the backend SSE stream
 * (`odds` / `settlement` events) and falls back to polling if the stream
 * keeps failing. Tracks a short-lived up/down flash per selection.
 */
export function useLiveOdds(matchId: string, onSettlement?: (marketId: string) => void) {
  const [board, setBoard] = useState<OddsBoard | null>(null);
  const [flashes, setFlashes] = useState<Record<string, OddsFlash>>({});
  const [connection, setConnection] = useState<OddsConnection>('connecting');
  const [loaded, setLoaded] = useState(false);

  const prices = useRef<Map<string, number>>(new Map());
  const flashTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const onSettlementRef = useRef(onSettlement);
  onSettlementRef.current = onSettlement;

  const apply = useCallback((next: OddsBoard) => {
    const moved: Record<string, OddsFlash> = {};
    for (const m of next.markets) {
      for (const sel of m.selections) {
        const before = prices.current.get(sel.oddsId);
        if (before !== undefined && before !== sel.decimalOdds) moved[sel.oddsId] = sel.decimalOdds > before ? 'up' : 'down';
        prices.current.set(sel.oddsId, sel.decimalOdds);
      }
    }
    if (Object.keys(moved).length > 0) {
      setFlashes((f) => ({ ...f, ...moved }));
      for (const id of Object.keys(moved)) {
        clearTimeout(flashTimers.current.get(id));
        flashTimers.current.set(
          id,
          setTimeout(() => {
            setFlashes((f) => {
              const { [id]: _drop, ...rest } = f;
              return rest;
            });
          }, FLASH_MS)
        );
      }
    }
    setBoard(next);
    setLoaded(true);
    useCricketBetStore.getState().syncBoard(next);
  }, []);

  const refresh = useCallback(async () => {
    try {
      apply(await fetchBoard(matchId));
    } catch {
      setLoaded(true);
    }
  }, [matchId, apply]);

  useEffect(() => {
    let closed = false;
    let source: EventSource | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let failures = 0;

    const startPolling = () => {
      if (pollTimer) return;
      setConnection('polling');
      pollTimer = setInterval(() => {
        if (!document.hidden) refresh();
      }, POLL_MS);
    };

    refresh();

    if (typeof EventSource === 'undefined') {
      startPolling();
    } else {
      source = new EventSource(`${REALTIME_URL}/api/matches/${encodeURIComponent(matchId)}/events`);
      source.onopen = () => {
        failures = 0;
        setConnection('live');
      };
      source.addEventListener('odds', (e) => {
        try {
          const msg = JSON.parse((e as MessageEvent).data);
          if (msg.board) apply(msg.board as OddsBoard);
        } catch {}
      });
      source.addEventListener('settlement', (e) => {
        try {
          const msg = JSON.parse((e as MessageEvent).data);
          onSettlementRef.current?.(msg.marketId);
        } catch {}
      });
      source.onerror = () => {
        failures++;
        if (failures >= SSE_FAILURES_BEFORE_POLLING && !closed) {
          source?.close();
          startPolling();
        } else {
          setConnection('connecting');
        }
      };
    }

    return () => {
      closed = true;
      source?.close();
      if (pollTimer) clearInterval(pollTimer);
      flashTimers.current.forEach((t) => clearTimeout(t));
      flashTimers.current.clear();
    };
  }, [matchId, refresh, apply]);

  return { board, flashes, connection, loaded, refresh };
}
