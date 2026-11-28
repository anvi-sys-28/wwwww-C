'use client';

import React from 'react';
import { useRouletteStore } from '@/lib/roulette/useRouletteStore';
import { Lock, Sparkles, Disc } from 'lucide-react';

export function RouletteLiveCountdown() {
  const livePhase = useRouletteStore((s) => s.livePhase);
  const liveTimeRemaining = useRouletteStore((s) => s.liveTimeRemaining);
  const livePhaseProgress = useRouletteStore((s) => s.livePhaseProgress);
  const winningNumber = useRouletteStore((s) => s.winningNumber);
  const spinResult = useRouletteStore((s) => s.spinResult);

  const secondsInt = Math.max(0, Math.ceil(liveTimeRemaining));
  const isBetting = livePhase === 'betting';
  const isSpinning = livePhase === 'spinning';
  const isSettled = livePhase === 'settled';

  // Dynamic color coding for betting phase urgency (15s total)
  let ringColor = '#10b981'; // emerald
  let glowColor = 'rgba(16, 185, 129, 0.4)';
  let textColor = 'text-emerald-400';
  let badgeBg = 'bg-emerald-950/80 border-emerald-500/40';

  if (isBetting) {
    if (secondsInt <= 3) {
      ringColor = '#ef4444'; // urgent red
      glowColor = 'rgba(239, 68, 68, 0.5)';
      textColor = 'text-red-400 animate-pulse';
      badgeBg = 'bg-red-950/80 border-red-500/50';
    } else if (secondsInt <= 6) {
      ringColor = '#f59e0b'; // amber warning
      glowColor = 'rgba(245, 158, 11, 0.4)';
      textColor = 'text-amber-300';
      badgeBg = 'bg-amber-950/80 border-amber-500/40';
    }
  }

  // Circular SVG progress math (radius 18, circumference ~113.1)
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = isBetting
    ? circumference * livePhaseProgress
    : isSpinning
    ? circumference * (1 - livePhaseProgress)
    : 0;

  return (
    <div className="select-none pointer-events-auto">
      {/* 1. BETTING PHASE: 15-Second Active Countdown Ring */}
      {isBetting && (
        <div
          className={`flex items-center gap-3 px-4 py-1.5 rounded-full backdrop-blur-md border shadow-2xl transition-all duration-200 ${badgeBg}`}
          style={{ boxShadow: `0 4px 20px ${glowColor}` }}
        >
          {/* Circular SVG Countdown Gauge */}
          <div className="relative w-11 h-11 flex items-center justify-center">
            <svg className="w-11 h-11 -rotate-90 transform-gpu" viewBox="0 0 44 44">
              {/* Background track circle */}
              <circle
                cx="22"
                cy="22"
                r={radius}
                fill="none"
                stroke="rgba(255, 255, 255, 0.15)"
                strokeWidth="3.5"
              />
              {/* Active animated countdown ring */}
              <circle
                cx="22"
                cy="22"
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth="3.5"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-100 ease-linear"
              />
            </svg>
            {/* Big Countdown Number (15 -> 0) */}
            <span
              className={`absolute inset-0 flex items-center justify-center font-black text-sm font-mono tracking-tight ${textColor}`}
            >
              {secondsInt}
            </span>
          </div>

          {/* Place Your Bets Label */}
          <div className="flex flex-col text-left">
            <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5 leading-tight">
              PLACE YOUR BETS
              <span className={`text-[10px] font-mono font-bold ${textColor}`}>
                {liveTimeRemaining.toFixed(1)}s
              </span>
            </span>
            <span className="text-[10px] text-neutral-300 font-medium leading-tight">
              {secondsInt > 5 ? 'Select chips & click numbers' : 'Bets closing soon!'}
            </span>
          </div>
        </div>
      )}

      {/* 2. SPINNING PHASE: 15-Second Ball Spin Suspense Countdown */}
      {isSpinning && (
        <div className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-black/85 backdrop-blur-md border border-red-500/40 shadow-[0_4px_20px_rgba(239,68,68,0.35)] transition-all">
          <div className="relative w-9 h-9 rounded-full bg-red-950/80 border border-red-500/50 flex items-center justify-center text-red-400 shadow-md">
            <Lock className="w-4 h-4 text-red-400 stroke-[2.5]" />
          </div>

          <div className="flex flex-col text-left">
            <span className="text-xs font-black uppercase tracking-wider text-red-400 flex items-center gap-1.5 leading-tight">
              BETS CLOSED
              <span className="text-[10px] font-mono font-bold text-amber-300 bg-amber-950/80 px-1.5 py-0.5 rounded border border-amber-500/30">
                {liveTimeRemaining.toFixed(1)}s
              </span>
            </span>
            <span className="text-[10px] text-neutral-300 font-medium leading-tight flex items-center gap-1">
              <Disc className="w-3 h-3 text-amber-400 animate-spin" />
              Ball decelerating into pocket...
            </span>
          </div>
        </div>
      )}

      {/* 3. SETTLED PHASE: Winning Number Presentation & Next Round Countdown */}
      {isSettled && (
        <div className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-black/85 backdrop-blur-md border border-amber-500/40 shadow-[0_4px_20px_rgba(245,158,11,0.35)] transition-all">
          <div className="w-8 h-8 rounded-full bg-amber-500 text-black font-black flex items-center justify-center text-sm shadow-lg animate-bounce">
            {winningNumber ?? 0}
          </div>

          <div className="flex flex-col text-left">
            <span className="text-xs font-black uppercase tracking-wider text-[#f5d27a] flex items-center gap-1 leading-tight">
              <Sparkles className="w-3 h-3 text-amber-300" />
              RESULT: #{winningNumber}
            </span>
            <span className="text-[10px] text-neutral-300 font-medium leading-tight">
              {(spinResult?.totalPayout || 0) > 0 ? (
                <strong className="text-emerald-400">Won +{spinResult?.totalPayout} Coins!</strong>
              ) : (
                `Next round in ${secondsInt}s`
              )}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
