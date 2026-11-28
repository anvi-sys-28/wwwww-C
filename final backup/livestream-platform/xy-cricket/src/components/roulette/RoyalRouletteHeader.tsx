import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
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
  onQuit?: () => void;
}

export function RoyalRouletteHeader({
  viewMode,
  onToggleViewMode,
  onToggleChat,
  chatOpen,
  onQuit,
}: RoyalRouletteHeaderProps) {
  const navigate = useNavigate();
  const handleQuitGame = () => {
    if (onQuit) {
      onQuit();
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/play');
    }
  };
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
    const mainBox =
      document.getElementById('roulette-main-box') ||
      document.getElementById('game-main-box') ||
      document.documentElement;

    if (!document.fullscreenElement) {
      if (mainBox.requestFullscreen) {
        mainBox.requestFullscreen().catch(() => {});
      } else if ((mainBox as any).webkitRequestFullscreen) {
        (mainBox as any).webkitRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  return (
    <header className="relative z-30 w-full flex items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3.5 select-none pointer-events-auto">
      {/* Top Left: Quit Game / Back Button & Desktop Navigation */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleQuitGame}
          className="group flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white shadow-lg shadow-red-950/50 border border-red-400/50 transition-all active:scale-95 cursor-pointer font-black text-xs uppercase tracking-wider"
          title="Quit Game & Return to Platform"
        >
          <ArrowLeft className="w-4 h-4 text-white stroke-[2.5] group-hover:-translate-x-0.5 transition-transform" />
          <span>Quit Game</span>
        </button>

        {/* Casino Lobby Pill */}
        <Link
          to="/play"
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/60 hover:bg-black/85 backdrop-blur-md border border-white/15 text-neutral-200 hover:text-white text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
          title="Return to Casino Lobby"
        >
          <div className="w-4 h-4 rounded-full bg-white flex items-center justify-center font-black text-[10px] text-red-600 shadow-sm">
            E
          </div>
          <span>Lobby</span>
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
