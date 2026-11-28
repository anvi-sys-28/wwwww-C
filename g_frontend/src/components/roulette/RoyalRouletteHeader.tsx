'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Video,
  Box,
  HelpCircle,
  MessageSquare,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Menu,
  BarChart3,
  User,
} from 'lucide-react';
import { useRouletteStore } from '@/lib/roulette/useRouletteStore';
import { useGameStore } from '@/lib/shared/useGameStore';
import { getNumberColor } from '@/lib/roulette/rouletteEngine';

interface RoyalRouletteHeaderProps {
  viewMode: 'video' | '3d';
  onToggleViewMode: () => void;
  onToggleChat?: () => void;
  chatOpen?: boolean;
}

export function RoyalRouletteHeader({
  viewMode,
  onToggleViewMode,
  onToggleChat,
  chatOpen,
}: RoyalRouletteHeaderProps) {
  const winningNumber = useRouletteStore((s) => s.winningNumber);
  const recentNumbers = useRouletteStore((s) => s.recentNumbers);
  const isSoundMuted = useRouletteStore((s) => s.isSoundMuted);
  const toggleSound = useRouletteStore((s) => s.toggleSound);
  const toggleStats = useRouletteStore((s) => s.toggleStats);
  const toggleSettings = useRouletteStore((s) => s.toggleSettings);
  const toggleAccountModal = useGameStore((s) => s.toggleAccountModal);
  const livePhase = useRouletteStore((s) => s.livePhase);
  const liveTimeRemaining = useRouletteStore((s) => s.liveTimeRemaining);

  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // The active or most recent winning number to show in the center gold badge
  const displayNum = winningNumber !== null ? winningNumber : (recentNumbers[0] ?? 14);
  const color = getNumberColor(displayNum);
  const isEven = displayNum !== 0 && displayNum % 2 === 0;
  const isZero = displayNum === 0;
  const evenOddText = isZero ? 'ZERO' : isEven ? 'EVEN' : 'ODD';
  const rangeText = isZero ? '0' : displayNum <= 18 ? '1-18' : '19-36';

  let badgeBg = 'bg-[#dc2626] border-red-400';
  if (color === 'black') badgeBg = 'bg-[#1e293b] border-slate-500';
  if (color === 'green') badgeBg = 'bg-[#15803d] border-emerald-400';

  return (
    <header className="relative z-30 w-full flex items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3.5 select-none pointer-events-auto">
      {/* Top Left: Red Pill "E LOBBY" Button & Desktop Navigation */}
      <div className="flex items-center gap-2">
        <Link
          href="/casino"
          className="group flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#dc2626] hover:bg-[#b91c1c] text-white shadow-lg shadow-red-950/40 border border-red-400/40 transition-all active:scale-95 cursor-pointer"
          title="Return to Casino Lobby"
        >
          {/* Circular E Icon */}
          <div className="w-5 h-5 rounded-full bg-white flex items-center justify-center font-black text-[11px] text-[#dc2626] shadow-sm">
            E
          </div>
          <span className="text-xs font-black uppercase tracking-wider">LOBBY</span>
        </Link>

        {/* Desktop Navigation Button: Probability Lab */}
        <button
          type="button"
          onClick={() => toggleStats(true)}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 hover:bg-black/85 backdrop-blur-md border border-white/15 text-neutral-200 hover:text-white text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
          title="University Probability Lab & Stats"
        >
          <BarChart3 className="w-3.5 h-3.5 text-amber-400" />
          <span>Stats & Lab</span>
        </button>

        {/* Desktop Navigation Button: Account & Coins */}
        <button
          type="button"
          onClick={() => toggleAccountModal(true)}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 hover:bg-black/85 backdrop-blur-md border border-white/15 text-neutral-200 hover:text-white text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
          title="Account Profile & Coins"
        >
          <User className="w-3.5 h-3.5 text-amber-400" />
          <span>Account</span>
        </button>
      </div>

      {/* Top Center: Winning Number Floating Badge with Gold Border */}
      <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-black/85 backdrop-blur-md border border-[#f59e0b] shadow-[0_0_20px_rgba(245,158,11,0.25)] transition-all">
        {/* Number Box */}
        <div
          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center font-black text-sm sm:text-base text-white shadow-md border ${badgeBg}`}
        >
          {displayNum}
        </div>

        {/* Number Details */}
        <div className="flex flex-col text-left">
          <span className="text-xs sm:text-sm font-black text-white tracking-wide leading-none">
            {displayNum} {color.toUpperCase()}
          </span>
          <span className="text-[10px] sm:text-[11px] font-semibold text-neutral-300 tracking-wider uppercase mt-0.5 leading-none">
            {evenOddText} - {rangeText}
          </span>
        </div>

        {/* Phase / Countdown Mini Pill */}
        <div className="flex items-center gap-1.5 pl-2.5 border-l border-white/20">
          <span className="relative flex h-2 w-2">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                livePhase === 'betting'
                  ? 'bg-emerald-400'
                  : livePhase === 'spinning'
                  ? 'bg-red-400'
                  : 'bg-amber-400'
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                livePhase === 'betting'
                  ? 'bg-emerald-500'
                  : livePhase === 'spinning'
                  ? 'bg-red-500'
                  : 'bg-amber-500'
              }`}
            />
          </span>
          <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-tight">
            {livePhase === 'betting' ? (
              <span className="text-emerald-400">{Math.ceil(liveTimeRemaining)}s</span>
            ) : livePhase === 'spinning' ? (
              <span className="text-red-400">{liveTimeRemaining.toFixed(0)}s</span>
            ) : (
              <span className="text-amber-400">WIN</span>
            )}
          </span>
        </div>
      </div>

      {/* Top Right: Glass Action Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Toggle 3D / Video Stage with Clear Prominent Pill */}
        <button
          type="button"
          onClick={onToggleViewMode}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full backdrop-blur-md border transition-all active:scale-95 cursor-pointer font-bold text-xs ${
            viewMode === '3d'
              ? 'bg-amber-500/25 border-amber-400 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
              : 'bg-black/70 border-white/25 text-neutral-200 hover:text-white hover:bg-black/90 hover:border-amber-400/50'
          }`}
          title={viewMode === 'video' ? 'Switch to 3D Roulette Table' : 'Switch to Live Video Stream'}
        >
          {viewMode === 'video' ? (
            <>
              <Box className="w-3.5 h-3.5 text-amber-400" />
              <span>3D Table</span>
            </>
          ) : (
            <>
              <Video className="w-3.5 h-3.5 text-emerald-400" />
              <span>Live Video</span>
            </>
          )}
        </button>

        {/* Help / Probability Sheet */}
        <button
          type="button"
          onClick={() => toggleStats(true)}
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/60 backdrop-blur-md border border-white/15 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-black/80 transition-all active:scale-90"
          title="Game Rules & Probabilities"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Chat Toggle */}
        {onToggleChat && (
          <button
            type="button"
            onClick={onToggleChat}
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition-all active:scale-90 ${
              chatOpen
                ? 'bg-[#e11d48]/20 border-[#e11d48] text-[#e11d48]'
                : 'bg-black/60 border-white/15 text-neutral-300 hover:text-white hover:bg-black/80'
            }`}
            title="Live Winners Chat"
          >
            <MessageSquare className="w-4 h-4" />
          </button>
        )}

        {/* Sound Toggle */}
        <button
          type="button"
          onClick={toggleSound}
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/60 backdrop-blur-md border border-white/15 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-black/80 transition-all active:scale-90"
          title={isSoundMuted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {isSoundMuted ? (
            <VolumeX className="w-4 h-4 text-red-400" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#f59e0b]" />
          )}
        </button>

        {/* Fullscreen Toggle */}
        <button
          type="button"
          onClick={handleToggleFullscreen}
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/60 backdrop-blur-md border border-white/15 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-black/80 transition-all active:scale-90"
          title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
        >
          {isFullscreen ? (
            <Minimize className="w-4 h-4" />
          ) : (
            <Maximize className="w-4 h-4" />
          )}
        </button>

        {/* Menu / Settings */}
        <button
          type="button"
          onClick={() => toggleSettings(true)}
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/60 backdrop-blur-md border border-white/15 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-black/80 transition-all active:scale-90"
          title="Settings"
        >
          <Menu className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
