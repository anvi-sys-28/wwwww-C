import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouletteStore } from '@/lib/roulette/useRouletteStore';
import {
  RED_NUMBERS,
  BLACK_NUMBERS,
  PlacedBet,
} from '@/lib/roulette/rouletteEngine';
import { CasinoChip } from './CasinoChip';
import { RoyalChipSelector } from './RoyalChipSelector';

// Betting category arrays
const EVEN_NUMBERS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36];
const ODD_NUMBERS = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35];
const LOW_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const HIGH_NUMBERS = [19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36];
const DOZEN_1_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const DOZEN_2_NUMBERS = [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24];
const DOZEN_3_NUMBERS = [25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36];

// European numbers rows (top, middle, bottom)
const ROW_1 = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36];
const ROW_2 = [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35];
const ROW_3 = [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34];

interface RoyalBettingBoardProps {
  luckyMultipliers?: Record<number, number>;
  hideBottomChips?: boolean;
}

export function RoyalBettingBoard({ luckyMultipliers = {}, hideBottomChips = false }: RoyalBettingBoardProps) {
  const bets = useRouletteStore((s) => s.bets);
  const placeBet = useRouletteStore((s) => s.placeBet);
  const winningNumber = useRouletteStore((s) => s.winningNumber);
  const isResultRevealed = useRouletteStore((s) => s.isResultRevealed);
  const spinState = useRouletteStore((s) => s.spinState);
  const isLiveMode = useRouletteStore((s) => s.isLiveMode);
  const livePhase = useRouletteStore((s) => s.livePhase);

  // Locked during spinning & settlement
  const isTableLocked = spinState === 'spinning' || spinState === 'settled' || (isLiveMode && livePhase !== 'betting');

  // 3D Slant / Tilt state: Slanted backwards when bets close & wheel spins; slowly rises upright when bets open
  const isSlanted = (isLiveMode && livePhase !== 'betting') || (!isLiveMode && spinState !== 'idle');

  // Hover states: board hover & hovered category/number
  const [isBoardHovered, setIsBoardHovered] = useState(false);
  const [hoveredTarget, setHoveredTarget] = useState<string | null>(null);

  // Translucent when bet is closed OR when cursor is out of the table on PC
  const isTranslucent = isTableLocked || !isBoardHovered;

  // Compute the set of highlighted numbers based on current hovered category
  const highlightedNumbers = useMemo<Set<number>>(() => {
    if (!hoveredTarget) return new Set();

    if (hoveredTarget === 'even') return new Set(EVEN_NUMBERS);
    if (hoveredTarget === 'odd') return new Set(ODD_NUMBERS);
    if (hoveredTarget === 'red') return RED_NUMBERS;
    if (hoveredTarget === 'black') return BLACK_NUMBERS;
    if (hoveredTarget === 'low') return new Set(LOW_NUMBERS);
    if (hoveredTarget === 'high') return new Set(HIGH_NUMBERS);
    if (hoveredTarget === 'dozen_1') return new Set(DOZEN_1_NUMBERS);
    if (hoveredTarget === 'dozen_2') return new Set(DOZEN_2_NUMBERS);
    if (hoveredTarget === 'dozen_3') return new Set(DOZEN_3_NUMBERS);
    if (hoveredTarget === 'column_1') return new Set(ROW_3);
    if (hoveredTarget === 'column_2') return new Set(ROW_2);
    if (hoveredTarget === 'column_3') return new Set(ROW_1);

    if (hoveredTarget.startsWith('num-')) {
      const num = parseInt(hoveredTarget.replace('num-', ''), 10);
      if (!isNaN(num)) return new Set([num]);
    }

    return new Set();
  }, [hoveredTarget]);

  // Interactive Bet Notification / Error Toast
  const [betErrorToast, setBetErrorToast] = useState<{ message: string; insufficient?: boolean } | null>(null);

  useEffect(() => {
    const handleBetError = (e: any) => {
      setBetErrorToast({
        message: e.detail?.message || 'Cannot place bet right now',
        insufficient: !!e.detail?.insufficientBalance,
      });
      setTimeout(() => {
        setBetErrorToast(null);
      }, 3500);
    };

    window.addEventListener('casino_bet_error', handleBetError);
    return () => window.removeEventListener('casino_bet_error', handleBetError);
  }, []);

  // Click handler for numbers (0..36)
  const handleCellClick = useCallback(
    (num: number) => {
      placeBet(`straight-${num}`, 'straight', `${num}`, [num]);
    },
    [placeBet]
  );

  // Render placed chip stack on a betting target
  const renderPlacedChip = (key: string) => {
    const bet: PlacedBet | undefined = bets[key];
    if (!bet || bet.amount <= 0) return null;

    // Find highest chip used in this bet
    const chipKeys = Object.keys(bet.chips)
      .map(Number)
      .filter((k) => (bet.chips[k] || 0) > 0)
      .sort((a, b) => b - a);

    const highestDenom = chipKeys[0] || 20;
    const totalCount = Object.values(bet.chips).reduce((a, b) => a + b, 0);

    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none transform-gpu animate-in zoom-in-50 duration-150">
        <CasinoChip
          denomination={highestDenom}
          size="sm"
          count={totalCount}
          className="shadow-2xl"
        />
      </div>
    );
  };

  return (
    <div
      onMouseEnter={() => setIsBoardHovered(true)}
      onMouseLeave={() => {
        setIsBoardHovered(false);
        setHoveredTarget(null);
      }}
      className="flex flex-col items-center select-none pointer-events-auto w-full max-w-[640px]"
      style={{
        perspective: '850px',
        perspectiveOrigin: '50% 100%',
      }}
    >
      {/* Interactive Bet Feedback / Locked / Balance Toast Notification */}
      {betErrorToast && (
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#121214]/95 border border-amber-400/60 shadow-[0_0_20px_rgba(251,191,36,0.5)] text-xs font-bold text-amber-300 backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-200 pointer-events-auto">
          <span>{betErrorToast.message}</span>
          {betErrorToast.insufficient && (
            <button
              type="button"
              onClick={() => {
                useRouletteStore.getState().addBalance(10000);
                setBetErrorToast(null);
              }}
              className="ml-1 px-2 py-0.5 rounded bg-gradient-to-r from-amber-400 to-yellow-300 text-black text-[10px] font-black uppercase tracking-wider hover:brightness-110 cursor-pointer shadow"
            >
              + ₹10,000 Demo Coins
            </button>
          )}
        </div>
      )}

      {/* 1. Main Betting Felt Grid Container - 3D Slanted when bets closed & wheel spins; slowly rises when bets open */}
      <div
        style={{
          transformStyle: 'preserve-3d',
          transformOrigin: '50% 90%',
          transform: isSlanted
            ? 'rotateX(55deg) translateY(24px) scale(0.96)'
            : 'rotateX(0deg) translateY(0px) scale(1)',
          transition: 'transform 1.3s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 1.3s ease, filter 1.3s ease',
          boxShadow: isSlanted
            ? '0 30px 60px -10px rgba(0,0,0,0.95), 0 10px 20px -5px rgba(0,0,0,0.8), inset 0 1px 1px rgba(255,255,255,0.2)'
            : '0 10px 35px rgba(0,0,0,0.85), inset 0 1px 1px rgba(255,255,255,0.1)',
          filter: isSlanted ? 'brightness(0.95) contrast(1.05)' : 'brightness(1) contrast(1)',
        }}
        className={`relative w-full rounded-2xl p-1.5 overflow-hidden transition-colors duration-500 ${
          isTranslucent
            ? 'bg-black/40 backdrop-blur-[2px] border border-white/20'
            : 'bg-black/85 backdrop-blur-md border border-white/25'
        }`}
      >
        {/* Numbers Grid: Green 0 on left, 12 columns x 3 rows, 2 to 1 columns on right */}
        <div
          className={`grid grid-cols-[38px_repeat(12,minmax(0,1fr))_42px] gap-[1.5px] p-[1.5px] rounded-xl overflow-hidden transition-colors duration-300 ${
            isTranslucent ? 'bg-transparent' : 'bg-neutral-950/80'
          }`}
        >
          {/* Zero (0) Column spanning 3 rows */}
          <button
            type="button"
            onClick={() => handleCellClick(0)}
            onMouseEnter={() => setHoveredTarget('num-0')}
            onMouseLeave={() => setHoveredTarget(null)}
            className={`row-span-3 relative flex items-center justify-center font-black text-base transition-all rounded-l-lg border border-white/20 ${
              highlightedNumbers.has(0)
                ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] brightness-125 z-20'
                : ''
            } ${
              winningNumber === 0 && isResultRevealed
                ? 'ring-2 ring-amber-400 bg-emerald-500/80 z-20 shadow-[0_0_15px_rgba(251,191,36,0.9)] animate-pulse'
                : isSlanted
                ? 'bg-[#0e6135]/90 hover:bg-[#127c44] text-white'
                : 'bg-[#0e6135] hover:bg-[#158f4e] text-white'
            } cursor-pointer active:scale-[0.98]`}
          >
            <span>0</span>
            {renderPlacedChip('straight-0')}
          </button>

          {/* Row 1: Numbers [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36] */}
          {ROW_1.map((num) => {
            const isRed = RED_NUMBERS.has(num);
            const isHighlighted = highlightedNumbers.has(num);
            const isWinning = isResultRevealed && winningNumber === num;
            const mult = luckyMultipliers[num];

            return (
              <button
                key={num}
                type="button"
                onClick={() => handleCellClick(num)}
                onMouseEnter={() => setHoveredTarget(`num-${num}`)}
                onMouseLeave={() => setHoveredTarget(null)}
                className={`relative h-9 sm:h-10 flex items-center justify-center font-black text-xs sm:text-sm transition-all border border-white/20 cursor-pointer active:scale-[0.97] ${
                  isRed
                    ? 'bg-[#991b1b] hover:bg-[#b91c1c] text-white'
                    : 'bg-[#141720] hover:bg-[#202634] text-white'
                } ${
                  isHighlighted
                    ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] brightness-125 z-20'
                    : ''
                } ${
                  isWinning
                    ? 'ring-2 ring-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.9)] z-20 animate-pulse'
                    : ''
                } ${
                  mult
                    ? 'border-2 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.85)] z-10'
                    : ''
                }`}
              >
                {mult ? (
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-[10px] sm:text-xs font-black text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)] leading-none">
                      {mult}X
                    </span>
                  </div>
                ) : (
                  <span>{num}</span>
                )}
                {renderPlacedChip(`straight-${num}`)}
              </button>
            );
          })}

          {/* Column Bet: 2 to 1 (Row 1) */}
          <button
            type="button"
            onClick={() => placeBet('column_3', 'column_3', '2 to 1', ROW_1)}
            onMouseEnter={() => setHoveredTarget('column_3')}
            onMouseLeave={() => setHoveredTarget(null)}
            className={`relative h-9 sm:h-10 flex items-center justify-center font-black text-[10px] sm:text-xs rounded-r-lg border border-white/20 transition-all cursor-pointer active:scale-[0.97] bg-[#141720] hover:bg-[#202634] text-neutral-200 ${
              hoveredTarget === 'column_3'
                ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] text-white brightness-125 z-20'
                : ''
            }`}
          >
            <span>2 to 1</span>
            {renderPlacedChip('column_3')}
          </button>

          {/* Row 2: Numbers [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35] */}
          {ROW_2.map((num) => {
            const isRed = RED_NUMBERS.has(num);
            const isHighlighted = highlightedNumbers.has(num);
            const isWinning = isResultRevealed && winningNumber === num;
            const mult = luckyMultipliers[num];

            return (
              <button
                key={num}
                type="button"
                onClick={() => handleCellClick(num)}
                onMouseEnter={() => setHoveredTarget(`num-${num}`)}
                onMouseLeave={() => setHoveredTarget(null)}
                className={`relative h-9 sm:h-10 flex items-center justify-center font-black text-xs sm:text-sm transition-all border border-white/20 cursor-pointer active:scale-[0.97] ${
                  isRed
                    ? 'bg-[#991b1b] hover:bg-[#b91c1c] text-white'
                    : 'bg-[#141720] hover:bg-[#202634] text-white'
                } ${
                  isHighlighted
                    ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] brightness-125 z-20'
                    : ''
                } ${
                  isWinning
                    ? 'ring-2 ring-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.9)] z-20 animate-pulse'
                    : ''
                } ${
                  mult
                    ? 'border-2 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.85)] z-10'
                    : ''
                }`}
              >
                {mult ? (
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-[10px] sm:text-xs font-black text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)] leading-none">
                      {mult}X
                    </span>
                  </div>
                ) : (
                  <span>{num}</span>
                )}
                {renderPlacedChip(`straight-${num}`)}
              </button>
            );
          })}

          {/* Column Bet: 2 to 1 (Row 2) */}
          <button
            type="button"
            onClick={() => placeBet('column_2', 'column_2', '2 to 1', ROW_2)}
            onMouseEnter={() => setHoveredTarget('column_2')}
            onMouseLeave={() => setHoveredTarget(null)}
            className={`relative h-9 sm:h-10 flex items-center justify-center font-black text-[10px] sm:text-xs rounded-r-lg border border-white/20 transition-all cursor-pointer active:scale-[0.97] bg-[#141720] hover:bg-[#202634] text-neutral-200 ${
              hoveredTarget === 'column_2'
                ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] text-white brightness-125 z-20'
                : ''
            }`}
          >
            <span>2 to 1</span>
            {renderPlacedChip('column_2')}
          </button>

          {/* Row 3: Numbers [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34] */}
          {ROW_3.map((num) => {
            const isRed = RED_NUMBERS.has(num);
            const isHighlighted = highlightedNumbers.has(num);
            const isWinning = isResultRevealed && winningNumber === num;
            const mult = luckyMultipliers[num];

            return (
              <button
                key={num}
                type="button"
                onClick={() => handleCellClick(num)}
                onMouseEnter={() => setHoveredTarget(`num-${num}`)}
                onMouseLeave={() => setHoveredTarget(null)}
                className={`relative h-9 sm:h-10 flex items-center justify-center font-black text-xs sm:text-sm transition-all border border-white/20 cursor-pointer active:scale-[0.97] ${
                  isRed
                    ? 'bg-[#991b1b] hover:bg-[#b91c1c] text-white'
                    : 'bg-[#141720] hover:bg-[#202634] text-white'
                } ${
                  isHighlighted
                    ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] brightness-125 z-20'
                    : ''
                } ${
                  isWinning
                    ? 'ring-2 ring-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.9)] z-20 animate-pulse'
                    : ''
                } ${
                  mult
                    ? 'border-2 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.85)] z-10'
                    : ''
                }`}
              >
                {mult ? (
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-[10px] sm:text-xs font-black text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)] leading-none">
                      {mult}X
                    </span>
                  </div>
                ) : (
                  <span>{num}</span>
                )}
                {renderPlacedChip(`straight-${num}`)}
              </button>
            );
          })}

          {/* Column Bet: 2 to 1 (Row 3) */}
          <button
            type="button"
            onClick={() => placeBet('column_1', 'column_1', '2 to 1', ROW_3)}
            onMouseEnter={() => setHoveredTarget('column_1')}
            onMouseLeave={() => setHoveredTarget(null)}
            className={`relative h-9 sm:h-10 flex items-center justify-center font-black text-[10px] sm:text-xs rounded-r-lg border border-white/20 transition-all cursor-pointer active:scale-[0.97] bg-[#141720] hover:bg-[#202634] text-neutral-200 ${
              hoveredTarget === 'column_1'
                ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] text-white brightness-125 z-20'
                : ''
            }`}
          >
            <span>2 to 1</span>
            {renderPlacedChip('column_1')}
          </button>
        </div>

        {/* 2. Dozens Row (1st 12, 2nd 12, 3rd 12) */}
        <div
          className={`grid grid-cols-[38px_repeat(3,1fr)_42px] gap-[1.5px] p-[1.5px] mt-[1.5px] rounded-lg transition-colors duration-300 ${
            isTranslucent ? 'bg-transparent' : 'bg-neutral-950/80'
          }`}
        >
          <div className="h-7" />
          {/* 1st 12 */}
          <button
            type="button"
            onClick={() => placeBet('dozen_1', 'dozen_1', '1st 12', DOZEN_1_NUMBERS)}
            onMouseEnter={() => setHoveredTarget('dozen_1')}
            onMouseLeave={() => setHoveredTarget(null)}
            className={`relative h-7 flex items-center justify-center font-black text-xs border border-white/20 transition-all cursor-pointer active:scale-[0.98] bg-[#141720] hover:bg-[#202634] text-neutral-200 ${
              hoveredTarget === 'dozen_1'
                ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] text-white brightness-125 z-20'
                : ''
            }`}
          >
            <span>1st 12</span>
            {renderPlacedChip('dozen_1')}
          </button>

          {/* 2nd 12 */}
          <button
            type="button"
            onClick={() => placeBet('dozen_2', 'dozen_2', '2nd 12', DOZEN_2_NUMBERS)}
            onMouseEnter={() => setHoveredTarget('dozen_2')}
            onMouseLeave={() => setHoveredTarget(null)}
            className={`relative h-7 flex items-center justify-center font-black text-xs border border-white/20 transition-all cursor-pointer active:scale-[0.98] bg-[#141720] hover:bg-[#202634] text-neutral-200 ${
              hoveredTarget === 'dozen_2'
                ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] text-white brightness-125 z-20'
                : ''
            }`}
          >
            <span>2nd 12</span>
            {renderPlacedChip('dozen_2')}
          </button>

          {/* 3rd 12 */}
          <button
            type="button"
            onClick={() => placeBet('dozen_3', 'dozen_3', '3rd 12', DOZEN_3_NUMBERS)}
            onMouseEnter={() => setHoveredTarget('dozen_3')}
            onMouseLeave={() => setHoveredTarget(null)}
            className={`relative h-7 flex items-center justify-center font-black text-xs border border-white/20 transition-all cursor-pointer active:scale-[0.98] bg-[#141720] hover:bg-[#202634] text-neutral-200 ${
              hoveredTarget === 'dozen_3'
                ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] text-white brightness-125 z-20'
                : ''
            }`}
          >
            <span>3rd 12</span>
            {renderPlacedChip('dozen_3')}
          </button>
          <div className="h-7" />
        </div>

        {/* 3. Outside Bets Row (1-18, EVEN, Red Diamond, Black Diamond, ODD, 19-36) */}
        <div
          className={`grid grid-cols-[38px_repeat(6,1fr)_42px] gap-[1.5px] p-[1.5px] mt-[1.5px] rounded-b-xl transition-colors duration-300 ${
            isTranslucent ? 'bg-transparent' : 'bg-neutral-950/80'
          }`}
        >
          <div className="h-7" />

          {/* 1-18 */}
          <button
            type="button"
            onClick={() => placeBet('low', 'low', '1-18', LOW_NUMBERS)}
            onMouseEnter={() => setHoveredTarget('low')}
            onMouseLeave={() => setHoveredTarget(null)}
            className={`relative h-7 flex items-center justify-center font-black text-xs border border-white/20 transition-all cursor-pointer active:scale-[0.98] bg-[#141720] hover:bg-[#202634] text-neutral-200 ${
              hoveredTarget === 'low'
                ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] text-white brightness-125 z-20'
                : ''
            }`}
          >
            <span>1–18</span>
            {renderPlacedChip('low')}
          </button>

          {/* EVEN */}
          <button
            type="button"
            onClick={() => placeBet('even', 'even', 'EVEN', EVEN_NUMBERS)}
            onMouseEnter={() => setHoveredTarget('even')}
            onMouseLeave={() => setHoveredTarget(null)}
            className={`relative h-7 flex items-center justify-center font-black text-xs border border-white/20 transition-all cursor-pointer active:scale-[0.98] bg-[#141720] hover:bg-[#202634] text-neutral-200 ${
              hoveredTarget === 'even'
                ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] text-white brightness-125 z-20'
                : ''
            }`}
          >
            <span>EVEN</span>
            {renderPlacedChip('even')}
          </button>

          {/* Red Diamond (RED) */}
          <button
            type="button"
            onClick={() => placeBet('red', 'red', 'RED', Array.from(RED_NUMBERS))}
            onMouseEnter={() => setHoveredTarget('red')}
            onMouseLeave={() => setHoveredTarget(null)}
            className={`relative h-7 flex items-center justify-center border border-white/20 transition-all cursor-pointer active:scale-[0.98] bg-[#141720] hover:bg-[#202634] ${
              hoveredTarget === 'red'
                ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] brightness-125 z-20'
                : ''
            }`}
            title="Red Numbers"
          >
            <div className="w-3.5 h-3.5 bg-[#dc2626] rotate-45 border border-red-400 shadow-sm" />
            {renderPlacedChip('red')}
          </button>

          {/* Black Diamond (BLACK) */}
          <button
            type="button"
            onClick={() => placeBet('black', 'black', 'BLACK', Array.from(BLACK_NUMBERS))}
            onMouseEnter={() => setHoveredTarget('black')}
            onMouseLeave={() => setHoveredTarget(null)}
            className={`relative h-7 flex items-center justify-center border border-white/20 transition-all cursor-pointer active:scale-[0.98] bg-[#141720] hover:bg-[#202634] ${
              hoveredTarget === 'black'
                ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] brightness-125 z-20'
                : ''
            }`}
            title="Black Numbers"
          >
            <div className="w-3.5 h-3.5 bg-[#0f172a] rotate-45 border border-slate-500 shadow-sm" />
            {renderPlacedChip('black')}
          </button>

          {/* ODD */}
          <button
            type="button"
            onClick={() => placeBet('odd', 'odd', 'ODD', ODD_NUMBERS)}
            onMouseEnter={() => setHoveredTarget('odd')}
            onMouseLeave={() => setHoveredTarget(null)}
            className={`relative h-7 flex items-center justify-center font-black text-xs border border-white/20 transition-all cursor-pointer active:scale-[0.98] bg-[#141720] hover:bg-[#202634] text-neutral-200 ${
              hoveredTarget === 'odd'
                ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] text-white brightness-125 z-20'
                : ''
            }`}
          >
            <span>ODD</span>
            {renderPlacedChip('odd')}
          </button>

          {/* 19-36 */}
          <button
            type="button"
            onClick={() => placeBet('high', 'high', '19-36', HIGH_NUMBERS)}
            onMouseEnter={() => setHoveredTarget('high')}
            onMouseLeave={() => setHoveredTarget(null)}
            className={`relative h-7 flex items-center justify-center font-black text-xs border border-white/20 transition-all cursor-pointer active:scale-[0.98] bg-[#141720] hover:bg-[#202634] text-neutral-200 ${
              hoveredTarget === 'high'
                ? 'ring-2 ring-white ring-inset shadow-[0_0_10px_rgba(255,255,255,0.85)] text-white brightness-125 z-20'
                : ''
            }`}
          >
            <span>19–36</span>
            {renderPlacedChip('high')}
          </button>
          <div className="h-7" />
        </div>
      </div>

      {/* 2. Optional Horizontal Chip Selector */}
      {!hideBottomChips && (
        <div className="w-full mt-2 flex justify-center">
          <RoyalChipSelector />
        </div>
      )}
    </div>
  );
}
