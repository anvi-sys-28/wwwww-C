'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { useCricketBetStore } from '@/lib/cricket/useCricketBetStore';
import type { OddsConnection, OddsFlash } from '@/lib/cricket/useLiveOdds';
import type { OddsBoard, PublicMarket } from '@/lib/cricket/types';
import { MarketCard } from './MarketCard';
import { OddsButton } from './OddsButton';

interface BettingMarketsProps {
  board: OddsBoard | null;
  loaded: boolean;
  flashes: Record<string, OddsFlash>;
  connection: OddsConnection;
  matchId: string;
}

const GROUPS: Array<{ title: string; types: PublicMarket['marketType'][] }> = [
  { title: 'Match', types: ['MATCH_WINNER', 'TOSS_WINNER'] },
  { title: 'Innings', types: ['INNINGS_RUNS'] },
  { title: 'Overs', types: ['OVER_RUNS'] },
];

function ConnectionBadge({ connection, stale }: { connection: OddsConnection; stale: boolean }) {
  if (stale) {
    return (
      <span className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden /> Live data delayed — in-play markets suspended
      </span>
    );
  }
  const text = connection === 'live' ? 'Live odds' : connection === 'polling' ? 'Odds refresh every 8s' : 'Connecting…';
  const dot = connection === 'live' ? 'bg-emerald-400 animate-pulse' : connection === 'polling' ? 'bg-amber-400' : 'bg-neutral-500';
  return (
    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-400">
      <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden /> {text}
    </span>
  );
}

export function BettingMarkets({ board, loaded, flashes, connection, matchId }: BettingMarketsProps) {
  const [showSettled, setShowSettled] = useState(false);
  const openBetsCount = useCricketBetStore((s) => s.selections.length);

  const { open, settled } = useMemo(() => {
    const markets = board?.markets ?? [];
    return {
      open: markets.filter((m) => m.status === 'ACTIVE' || m.status === 'SUSPENDED'),
      settled: markets.filter((m) => m.status === 'SETTLED' || m.status === 'VOID'),
    };
  }, [board]);

  if (!loaded) {
    return (
      <div className="space-y-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl border border-white/5 bg-[#0f1724]" />
        ))}
      </div>
    );
  }

  if (!board || board.markets.length === 0) {
    return (
      <div className="space-y-2 rounded-xl border border-white/10 bg-[#0f1724] p-6 text-center">
        <div className="text-2xl" aria-hidden>
          🎯
        </div>
        <h3 className="text-sm font-bold text-white">No betting markets for this match yet</h3>
        <p className="mx-auto max-w-sm text-xs text-neutral-400">
          Markets open automatically once the live feed picks the match up. Only T20 and ODI matches are offered.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <ConnectionBadge connection={connection} stale={Boolean(board.feed?.stale)} />
        {openBetsCount > 0 && <span className="text-[11px] font-bold text-amber-300">{openBetsCount} in betslip</span>}
      </div>

      {GROUPS.map((g) => {
        const markets = open.filter((m) => g.types.includes(m.marketType));
        if (markets.length === 0) return null;
        return (
          <section key={g.title} className="space-y-2">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-neutral-400">{g.title}</h3>
            {markets.map((m) => (
              <MarketCard key={m.id} market={m} matchId={matchId} flashes={flashes} />
            ))}
          </section>
        );
      })}

      {open.length === 0 && (
        <div className="rounded-xl border border-white/10 bg-[#0f1724] p-4 text-center text-xs text-neutral-400">
          All markets for this match are closed.
        </div>
      )}

      {settled.length > 0 && (
        <section className="space-y-2">
          <button
            type="button"
            onClick={() => setShowSettled((v) => !v)}
            className="flex w-full items-center justify-between text-[11px] font-black uppercase tracking-wider text-neutral-400 hover:text-neutral-200"
            aria-expanded={showSettled}
          >
            <span>Settled ({settled.length})</span>
            {showSettled ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {showSettled && settled.map((m) => <MarketCard key={m.id} market={m} matchId={matchId} flashes={flashes} />)}
        </section>
      )}

      <p className="text-[10px] leading-relaxed text-neutral-500">
        Prices are decimal odds (returns include your stake). In-play markets suspend after wickets, when live data is delayed,
        and before each over starts. Bets are settled automatically from the official result; tied or abandoned outcomes are void
        and stakes refunded.
      </p>
    </div>
  );
}

/** Compact Match Winner row shown under the score banner on every tab. */
export function MatchWinnerStrip({ board, flashes, matchId }: { board: OddsBoard | null; flashes: Record<string, OddsFlash>; matchId: string }) {
  const selections = useCricketBetStore((s) => s.selections);
  const toggleSelection = useCricketBetStore((s) => s.toggleSelection);
  const market = board?.markets.find((m) => m.marketType === 'MATCH_WINNER' && (m.status === 'ACTIVE' || m.status === 'SUSPENDED'));
  if (!market) return null;

  return (
    <div className="mx-auto mt-3 flex max-w-2xl items-center gap-2">
      <span className="shrink-0 text-[10px] font-black uppercase tracking-wider text-neutral-400">Winner</span>
      <div className="grid flex-1 grid-cols-2 gap-2">
        {market.selections.map((sel) => {
          const key = `${market.id}:${sel.outcome}`;
          return (
            <OddsButton
              key={sel.oddsId}
              compact
              label={sel.label}
              odds={sel.decimalOdds}
              locked={sel.suspended || market.status !== 'ACTIVE'}
              selected={selections.some((x) => x.key === key)}
              flash={flashes[sel.oddsId]}
              onClick={() =>
                toggleSelection({
                  matchId,
                  marketId: market.id,
                  marketName: market.name,
                  outcome: sel.outcome,
                  label: sel.label,
                  odds: sel.decimalOdds,
                  suspended: sel.suspended,
                })
              }
            />
          );
        })}
      </div>
    </div>
  );
}
