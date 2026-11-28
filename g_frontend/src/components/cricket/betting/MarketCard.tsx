'use client';

import React from 'react';
import { CheckCircle2, Lock, Radio } from 'lucide-react';
import { useCricketBetStore } from '@/lib/cricket/useCricketBetStore';
import type { OddsFlash } from '@/lib/cricket/useLiveOdds';
import { SUSPEND_REASON_TEXT, type PublicMarket } from '@/lib/cricket/types';
import { OddsButton } from './OddsButton';

interface MarketCardProps {
  market: PublicMarket;
  matchId: string;
  flashes: Record<string, OddsFlash>;
}

export function MarketCard({ market, matchId, flashes }: MarketCardProps) {
  const selections = useCricketBetStore((s) => s.selections);
  const toggleSelection = useCricketBetStore((s) => s.toggleSelection);

  const finished = market.status === 'SETTLED' || market.status === 'VOID';
  const suspended = market.status === 'SUSPENDED';
  const winner = market.selections.find((s) => s.outcome === market.winningOutcome);

  return (
    <div className={`rounded-xl border bg-[#0f1724] p-3.5 ${suspended ? 'border-white/5' : 'border-white/10'}`}>
      <div className="mb-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="truncate text-sm font-bold text-white">{market.name}</h4>
          {market.description && <p className="truncate text-[11px] text-neutral-400">{market.description}</p>}
        </div>
        {market.status === 'ACTIVE' && market.inPlay && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-red-600/20 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-red-300">
            <Radio className="h-3 w-3" aria-hidden /> In-play
          </span>
        )}
        {suspended && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-neutral-700/60 px-2 py-0.5 text-[10px] font-bold text-neutral-200">
            <Lock className="h-3 w-3" aria-hidden />
            {SUSPEND_REASON_TEXT[market.suspendReason ?? ''] ?? 'Suspended'}
          </span>
        )}
        {finished && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-600/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
            <CheckCircle2 className="h-3 w-3" aria-hidden />
            {market.status === 'VOID' ? 'Void — stakes refunded' : `Result: ${winner?.label ?? market.winningOutcome}`}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {market.selections.map((sel) => {
          const key = `${market.id}:${sel.outcome}`;
          return (
            <OddsButton
              key={sel.oddsId}
              label={sel.label}
              odds={sel.decimalOdds}
              locked={sel.suspended || market.status !== 'ACTIVE'}
              selected={selections.some((x) => x.key === key)}
              flash={flashes[sel.oddsId]}
              won={finished && market.winningOutcome === sel.outcome}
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
