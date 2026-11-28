'use client';

import React from 'react';
import { Lock, TrendingDown, TrendingUp } from 'lucide-react';
import type { OddsFlash } from '@/lib/cricket/useLiveOdds';

interface OddsButtonProps {
  label: string;
  odds: number;
  locked: boolean;
  selected: boolean;
  flash?: OddsFlash;
  won?: boolean;
  compact?: boolean;
  onClick: () => void;
}

export function OddsButton({ label, odds, locked, selected, flash, won, compact, onClick }: OddsButtonProps) {
  const tone = won
    ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
    : selected
    ? 'border-amber-300 bg-amber-400 text-neutral-950 shadow-[0_0_14px_rgba(251,191,36,0.45)]'
    : flash === 'up'
    ? 'border-emerald-400 bg-emerald-500/25 text-white'
    : flash === 'down'
    ? 'border-red-400 bg-red-500/25 text-white'
    : 'border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.09] hover:border-white/30';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={locked}
      aria-pressed={selected}
      aria-label={locked ? `${label}, suspended` : `${label} at ${odds.toFixed(2)}`}
      className={`relative flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-3 transition-colors duration-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 ${
        compact ? 'py-1.5' : 'py-2.5'
      } ${tone} ${locked && !won ? 'opacity-55' : ''}`}
    >
      <span className={`truncate text-left font-bold ${compact ? 'text-[11px]' : 'text-xs'} ${selected ? '' : 'text-neutral-200'}`}>
        {label}
      </span>
      <span className={`flex shrink-0 items-center gap-1 font-black tabular-nums ${compact ? 'text-xs' : 'text-sm'}`}>
        {flash === 'up' && !selected && <TrendingUp className="h-3.5 w-3.5 text-emerald-300" aria-hidden />}
        {flash === 'down' && !selected && <TrendingDown className="h-3.5 w-3.5 text-red-300" aria-hidden />}
        {locked && !won ? <Lock className="h-3.5 w-3.5 text-neutral-400" aria-hidden /> : odds.toFixed(2)}
      </span>
    </button>
  );
}
