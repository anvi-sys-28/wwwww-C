'use client';

import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { useRouletteStore } from '@/lib/roulette/useRouletteStore';
import { RED_NUMBERS } from '@/lib/roulette/rouletteEngine';

// European Roulette Wheel sequence
const RACETRACK_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

// French / Call Bet Sectors
const VOISINS_NUMBERS = [22, 18, 29, 7, 28, 12, 35, 3, 26, 0, 32, 15, 19, 4, 21, 2, 25];
const TIERS_NUMBERS = [27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33];
const ORPHELINS_NUMBERS = [1, 20, 14, 31, 9, 17, 34, 6];
const ZERO_NUMBERS = [12, 35, 3, 26, 0, 32, 15];

const CHIP_STEPS = [2, 5, 20, 100, 500, 2000, 10000, 50000, 100000];

export function RouletteRacetrack() {
  const bets = useRouletteStore((s) => s.bets);
  const placeBet = useRouletteStore((s) => s.placeBet);
  const selectedChip = useRouletteStore((s) => s.selectedChip);
  const setSelectedChip = useRouletteStore((s) => s.setSelectedChip);
  const balance = useRouletteStore((s) => s.balance);
  const winningNumber = useRouletteStore((s) => s.winningNumber);
  const spinState = useRouletteStore((s) => s.spinState);
  const isLiveMode = useRouletteStore((s) => s.isLiveMode);
  const livePhase = useRouletteStore((s) => s.livePhase);

  const isTableLocked = spinState === 'spinning' || spinState === 'settled' || (isLiveMode && livePhase !== 'betting');
  const totalStake = Object.values(bets).reduce((acc, b) => acc + b.amount, 0);

  // Stepper chip value
  const curStepIdx = Math.max(0, CHIP_STEPS.indexOf(selectedChip));
  const currentChipValue = CHIP_STEPS.includes(selectedChip) ? selectedChip : 2;

  const handleStepPrev = () => {
    if (curStepIdx > 0) {
      setSelectedChip(CHIP_STEPS[curStepIdx - 1]);
    }
  };

  const handleStepNext = () => {
    if (curStepIdx < CHIP_STEPS.length - 1) {
      setSelectedChip(CHIP_STEPS[curStepIdx + 1]);
    }
  };

  const handleSectorBet = (name: string, numbers: number[]) => {
    if (isTableLocked) return;
    numbers.forEach((num) => {
      placeBet(`straight-${num}`, 'straight', `${num}`, [num]);
    });
  };

  const handleSingleNumber = (num: number) => {
    if (isTableLocked) return;
    placeBet(`straight-${num}`, 'straight', `${num}`, [num]);
  };

  return (
    <div className="flex flex-col items-start gap-1 select-none pointer-events-auto">
      {/* Chip Stepper Control [- 2 +] */}
      <div className="flex items-center gap-1 mb-0.5">
        <div className="flex items-center bg-black/80 backdrop-blur-md rounded-full border border-white/20 px-2 py-0.5 shadow-lg">
          <button
            type="button"
            onClick={handleStepPrev}
            disabled={curStepIdx <= 0}
            className="w-4 h-4 rounded-full flex items-center justify-center text-neutral-400 hover:text-white disabled:opacity-30 transition-all"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="px-2 font-mono font-black text-xs text-white">
            {currentChipValue}
          </span>
          <button
            type="button"
            onClick={handleStepNext}
            disabled={curStepIdx >= CHIP_STEPS.length - 1}
            className="w-4 h-4 rounded-full flex items-center justify-center text-neutral-400 hover:text-white disabled:opacity-30 transition-all"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Elliptical Racetrack Container */}
      <div className="relative w-56 sm:w-64 h-24 sm:h-28 rounded-[48px] bg-black/75 backdrop-blur-md border border-white/20 p-2 shadow-2xl flex flex-col justify-between overflow-hidden">
        {/* Outer Circular Strip of Numbers */}
        <div className="flex items-center justify-between overflow-x-auto no-scrollbar gap-0.5 px-1 py-0.5">
          {RACETRACK_ORDER.slice(0, 19).map((num) => {
            const isRed = RED_NUMBERS.has(num);
            const isZero = num === 0;
            const isWin = winningNumber === num;
            const hasBet = !!bets[`straight-${num}`];

            return (
              <button
                key={`rt-top-${num}`}
                type="button"
                onClick={() => handleSingleNumber(num)}
                className={`w-3.5 h-4 flex items-center justify-center rounded-[2px] text-[7.5px] font-black transition-all ${
                  isZero
                    ? 'bg-emerald-600 text-white'
                    : isRed
                    ? 'bg-red-700 text-white'
                    : 'bg-neutral-800 text-white'
                } ${isWin ? 'ring-2 ring-amber-400 scale-110 z-10' : ''} ${
                  hasBet ? 'ring-1 ring-amber-300' : ''
                } hover:brightness-125`}
              >
                {num}
              </button>
            );
          })}
        </div>

        {/* Center Sector Buttons: ZERO | VOISINS | ORPHELINS | TIERS */}
        <div className="grid grid-cols-4 gap-1 px-2 my-auto">
          <button
            type="button"
            onClick={() => handleSectorBet('ZERO', ZERO_NUMBERS)}
            className="py-1 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-[8px] font-black tracking-wider text-neutral-300 hover:text-white transition-all uppercase active:scale-95"
          >
            ZERO
          </button>
          <button
            type="button"
            onClick={() => handleSectorBet('VOISINS', VOISINS_NUMBERS)}
            className="py-1 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-[8px] font-black tracking-wider text-neutral-300 hover:text-white transition-all uppercase active:scale-95"
          >
            VOISINS
          </button>
          <button
            type="button"
            onClick={() => handleSectorBet('ORPHELINS', ORPHELINS_NUMBERS)}
            className="py-1 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-[8px] font-black tracking-wider text-neutral-300 hover:text-white transition-all uppercase active:scale-95"
          >
            ORPHELINS
          </button>
          <button
            type="button"
            onClick={() => handleSectorBet('TIERS', TIERS_NUMBERS)}
            className="py-1 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-[8px] font-black tracking-wider text-neutral-300 hover:text-white transition-all uppercase active:scale-95"
          >
            TIERS
          </button>
        </div>

        {/* Bottom Numbers Sequence */}
        <div className="flex items-center justify-between overflow-x-auto no-scrollbar gap-0.5 px-1 py-0.5">
          {RACETRACK_ORDER.slice(19).map((num) => {
            const isRed = RED_NUMBERS.has(num);
            const isWin = winningNumber === num;
            const hasBet = !!bets[`straight-${num}`];

            return (
              <button
                key={`rt-bot-${num}`}
                type="button"
                onClick={() => handleSingleNumber(num)}
                className={`w-3.5 h-4 flex items-center justify-center rounded-[2px] text-[7.5px] font-black transition-all ${
                  isRed ? 'bg-red-700 text-white' : 'bg-neutral-800 text-white'
                } ${isWin ? 'ring-2 ring-amber-400 scale-110 z-10' : ''} ${
                  hasBet ? 'ring-1 ring-amber-300' : ''
                } hover:brightness-125`}
              >
                {num}
              </button>
            );
          })}
        </div>
      </div>

      {/* Balance & Total Bet Readout */}
      <div className="flex items-center gap-2 mt-1 text-[11px] sm:text-xs text-white drop-shadow">
        <span className="font-semibold text-neutral-300">
          Balance <strong className="text-white font-bold">₹ {balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
        </span>
        <span className="text-neutral-500">•</span>
        <span className="font-semibold text-neutral-300">
          Bet <strong className="text-[#f5d27a] font-bold">₹ {totalStake.toLocaleString('en-IN')}</strong>
        </span>
      </div>
    </div>
  );
}
