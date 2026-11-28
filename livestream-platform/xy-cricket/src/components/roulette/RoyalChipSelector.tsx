import React from 'react';
import { Undo2, RotateCw } from 'lucide-react';
import { useRouletteStore } from '@/lib/roulette/useRouletteStore';
import { CasinoChip, ChipDenomination } from './CasinoChip';

const CHIP_DENOMINATIONS: ChipDenomination[] = [
  20,
  100,
  500,
  2000,
  10000,
  50000,
  100000,
];

interface RoyalChipSelectorProps {
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export function RoyalChipSelector({
  orientation = 'horizontal',
  className = '',
}: RoyalChipSelectorProps) {
  const selectedChip = useRouletteStore((s) => s.selectedChip);
  const setSelectedChip = useRouletteStore((s) => s.setSelectedChip);
  const undoBet = useRouletteStore((s) => s.undoBet);
  const repeatBets = useRouletteStore((s) => s.repeatBets);
  const betHistoryStack = useRouletteStore((s) => s.betHistoryStack);
  const lastRoundBets = useRouletteStore((s) => s.lastRoundBets);
  const balance = useRouletteStore((s) => s.balance);
  const spinState = useRouletteStore((s) => s.spinState);
  const isLiveMode = useRouletteStore((s) => s.isLiveMode);
  const livePhase = useRouletteStore((s) => s.livePhase);

  // Active during betting phase
  const isBettingOpen = (!isLiveMode && spinState === 'idle') || (isLiveMode && livePhase === 'betting');
  const canUndo = isBettingOpen && betHistoryStack.length > 0;

  const lastRoundTotal = Object.values(lastRoundBets).reduce((acc, b) => acc + b.amount, 0);
  const canRebet = isBettingOpen && lastRoundTotal > 0 && balance >= lastRoundTotal;

  // VERTICAL LAYOUT (Placed on top of video on left side - LARGER CHIP SIZE)
  if (orientation === 'vertical') {
    return (
      <div className={`relative flex flex-col items-center gap-1.5 select-none transition-all duration-300 ${className}`}>
        {/* UNDO Button */}
        <button
          type="button"
          onClick={undoBet}
          disabled={!canUndo}
          className={`w-10 h-10 rounded-full bg-black/85 border border-white/20 text-white font-black text-[9px] flex items-center justify-center shadow-xl transition-all ${
            canUndo
              ? 'hover:bg-black active:scale-95 cursor-pointer hover:border-amber-400/60 text-amber-300 shadow-amber-950/40'
              : 'opacity-40 cursor-not-allowed border-white/10'
          }`}
          title="Undo last placed chip"
        >
          <Undo2 className="w-4 h-4 stroke-[2.5]" />
        </button>

        {/* 7 Realistic Physical Casino Chips in Vertical Column - Prominent Size 'md' */}
        <div className="flex flex-col items-center gap-1.5 bg-black/85 backdrop-blur-md px-2 py-2.5 rounded-full border border-white/20 shadow-[0_4px_25px_rgba(0,0,0,0.85)]">
          {CHIP_DENOMINATIONS.map((denom) => (
            <div
              key={denom}
              className={`transition-all duration-200 transform-gpu ${
                !isBettingOpen
                  ? 'opacity-60 cursor-pointer'
                  : 'opacity-100 cursor-pointer hover:scale-110 active:scale-95'
              }`}
            >
              <CasinoChip
                denomination={denom}
                size="md"
                selected={selectedChip === denom}
                onClick={() => {
                  setSelectedChip(denom);
                }}
              />
            </div>
          ))}
        </div>

        {/* REBET Button */}
        <button
          type="button"
          onClick={repeatBets}
          disabled={!canRebet}
          className={`w-10 h-10 rounded-full bg-[#107841] hover:bg-[#159451] text-white font-black text-[9px] flex items-center justify-center shadow-xl border border-emerald-400/50 transition-all ${
            canRebet
              ? 'active:scale-95 cursor-pointer shadow-emerald-950/60'
              : 'opacity-40 cursor-not-allowed bg-emerald-950/60 border-emerald-900'
          }`}
          title="Repeat previous round bets"
        >
          <RotateCw className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    );
  }

  // HORIZONTAL LAYOUT (Default fallback)
  return (
    <div className={`relative flex items-center justify-center gap-1.5 sm:gap-2.5 select-none transition-all duration-300 ${className}`}>
      {/* UNDO Button */}
      <button
        type="button"
        onClick={undoBet}
        disabled={!canUndo}
        className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-black/80 border border-white/20 text-white font-black text-[10px] sm:text-xs tracking-wider uppercase shadow-xl transition-all ${
          canUndo
            ? 'hover:bg-black active:scale-95 cursor-pointer hover:border-amber-400/50'
            : 'opacity-40 cursor-not-allowed border-white/10'
        }`}
        title="Undo last placed chip"
      >
        <Undo2 className="w-3.5 h-3.5 stroke-[2.5]" />
        <span>UNDO</span>
      </button>

      {/* 7 Realistic Physical Casino Chips */}
      <div className="flex items-center gap-1 sm:gap-1.5 bg-black/60 px-2 py-1 sm:py-1.5 rounded-full border border-white/15 shadow-2xl">
        {CHIP_DENOMINATIONS.map((denom) => (
          <div
            key={denom}
            className={`transition-all duration-200 transform-gpu ${
              !isBettingOpen
                ? 'opacity-40 pointer-events-none cursor-not-allowed'
                : 'opacity-100 cursor-pointer'
            }`}
          >
            <CasinoChip
              denomination={denom}
              size="md"
              selected={selectedChip === denom}
              onClick={() => {
                if (isBettingOpen) {
                  setSelectedChip(denom);
                }
              }}
            />
          </div>
        ))}
      </div>

      {/* REBET Button */}
      <button
        type="button"
        onClick={repeatBets}
        disabled={!canRebet}
        className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-[#107841] hover:bg-[#159451] text-white font-black text-[10px] sm:text-xs tracking-wider uppercase shadow-xl border border-emerald-400/50 transition-all ${
          canRebet
            ? 'active:scale-95 cursor-pointer shadow-emerald-950/60'
            : 'opacity-40 cursor-not-allowed bg-emerald-950/60 border-emerald-900'
        }`}
        title="Repeat previous round bets"
      >
        <RotateCw className="w-3.5 h-3.5 stroke-[2.5]" />
        <span>REBET</span>
      </button>
    </div>
  );
}
