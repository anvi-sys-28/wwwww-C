import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Sparkles, Flame, Trophy } from 'lucide-react';
import CasinoFirecrackersCanvas from './CasinoFirecrackersCanvas';
import PokerChipSvg from './PokerChipSvg';
import GoldCoinSvg from './GoldCoinSvg';
import { casinoAudio } from '../../utils/casinoAudio';

/**
 * 5-Second Spectacular Casino Preloader Overlay
 * Features:
 * - 3D Golden Extruded "WELCOME"
 * - Red 3D Satin Ribbon "TEST UR LUCK"
 * - Golden Shield & Crest
 * - Firecrackers Canvas explosions & confetti
 * - Tumbling 3D Poker Chips & Showering Gold Coins
 * - Web Audio Casino Sounds (Bell, Firecrackers, Coins, Fanfare)
 * - 5-Second Countdown & Golden Loading Bar
 */
export default function CasinoPreloader({ onComplete, autoStart = true }) {
  const [timeLeft, setTimeLeft] = useState(5);
  const [progress, setProgress] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [stageText, setStageText] = useState('💥 IGNITING CASINO ARENA...');

  useEffect(() => {
    // Play bell ring & fanfare initial audio
    casinoAudio.setMuted(isMuted);
    casinoAudio.playBellRing();
    setTimeout(() => casinoAudio.playCoinShower(), 600);
    setTimeout(() => casinoAudio.playCasinoFanfare(), 2500);

    const DURATION = 5000;
    const intervalTime = 50;
    const startTime = Date.now();

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, (elapsed / DURATION) * 100);
      const remainingSec = Math.max(0, Math.ceil((DURATION - elapsed) / 1000));

      setProgress(pct);
      setTimeLeft(remainingSec);

      if (elapsed < 1200) {
        setStageText('💥 IGNITING CASINO FIREWORKS...');
      } else if (elapsed < 2400) {
        setStageText('🪙 SHOWERING JACKPOT COINS & CHIPS...');
      } else if (elapsed < 3600) {
        setStageText('🎰 PREPARING ODDS & SLOTS...');
      } else if (elapsed < 4600) {
        setStageText('✨ WELCOME TO XY BETTING ARENA...');
      } else {
        setStageText('🚀 READY! ENTERING ARENA...');
      }

      if (elapsed >= DURATION) {
        clearInterval(timer);
        setTimeout(() => {
          if (onComplete) onComplete();
        }, 300);
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [onComplete]);

  const toggleSound = () => {
    const next = !isMuted;
    setIsMuted(next);
    casinoAudio.setMuted(next);
  };

  const handleSkip = () => {
    if (onComplete) onComplete();
  };

  return (
    <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center overflow-hidden bg-[#0c0418] select-none">
      {/* 1. Rotating Golden Light Rays Sunburst */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40">
        <div className="w-[180vw] h-[180vw] sm:w-[140vw] sm:h-[140vw] rounded-full animate-spin-slow bg-[radial-gradient(circle,rgba(234,179,8,0.25)_0%,rgba(168,85,247,0.15)_40%,transparent_70%)]" />
        <svg
          className="absolute w-[200vw] h-[200vw] animate-spin-slow opacity-30"
          viewBox="0 0 1000 1000"
        >
          <g fill="#ffd700">
            {Array.from({ length: 24 }).map((_, i) => (
              <polygon
                key={i}
                points="500,500 480,0 520,0"
                transform={`rotate(${i * 15} 500 500)`}
                opacity={i % 2 === 0 ? 0.35 : 0.15}
              />
            ))}
          </g>
        </svg>
      </div>

      {/* 2. Deep Casino Vignette Overlay */}
      <div className="absolute inset-0 bg-radial from-transparent via-[#0f041d]/70 to-[#07010e]/95 pointer-events-none" />

      {/* 3. High-Performance Canvas Fireworks & Confetti */}
      <CasinoFirecrackersCanvas isMuted={isMuted} />

      {/* 4. Top Utility Bar: Sound Toggle & Skip */}
      <div className="absolute top-5 inset-x-0 max-w-6xl mx-auto px-6 flex items-center justify-between z-30">
        <div className="flex items-center gap-2.5 bg-black/50 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-yellow-500/30 text-yellow-400 text-xs font-mono font-bold">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          <span>CASINO INTRO • {timeLeft}s</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleSound}
            className="p-2.5 rounded-full bg-black/60 hover:bg-black/80 border border-yellow-500/40 text-yellow-400 transition-transform active:scale-95"
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <button
            onClick={handleSkip}
            className="px-4 py-1.5 rounded-full bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-300 border border-yellow-400/50 text-xs font-bold uppercase tracking-wider backdrop-blur-md transition-all active:scale-95"
          >
            Skip &gt;&gt;
          </button>
        </div>
      </div>

      {/* 5. Cascading Floating Casino Poker Chips & Golden Coins */}
      {/* Top Left Coin */}
      <div className="absolute top-16 left-8 sm:left-24 animate-coin-flip pointer-events-none z-20">
        <GoldCoinSvg size={64} symbol="₹" />
      </div>
      {/* Top Right Poker Chip */}
      <div className="absolute top-20 right-10 sm:right-28 animate-chip-float pointer-events-none z-20">
        <PokerChipSvg color="red" size={68} />
      </div>
      {/* Mid Left Poker Chip */}
      <div className="absolute top-1/2 left-4 sm:left-14 -translate-y-1/2 animate-chip-float pointer-events-none z-20" style={{ animationDelay: '1s' }}>
        <PokerChipSvg color="purple" size={60} />
      </div>
      {/* Mid Right Gold Coin */}
      <div className="absolute top-1/2 right-6 sm:right-16 -translate-y-1/2 animate-coin-flip pointer-events-none z-20" style={{ animationDelay: '1.5s' }}>
        <GoldCoinSvg size={72} symbol="$" />
      </div>
      {/* Bottom Left Gold Coin */}
      <div className="absolute bottom-24 left-10 sm:left-32 animate-coin-flip pointer-events-none z-20" style={{ animationDelay: '0.7s' }}>
        <GoldCoinSvg size={58} symbol="₹" />
      </div>
      {/* Bottom Right Poker Chip */}
      <div className="absolute bottom-24 right-10 sm:right-32 animate-chip-float pointer-events-none z-20" style={{ animationDelay: '2s' }}>
        <PokerChipSvg color="red" size={64} />
      </div>

      {/* 6. CENTERPIECE: The Golden Shield, 3D "WELCOME", & Red "TEST UR LUCK" Ribbon */}
      <div className="relative z-20 flex flex-col items-center justify-center max-w-4xl px-4 text-center">
        {/* Golden Shield Background Container */}
        <div className="relative flex flex-col items-center justify-center">
          {/* Golden Shield SVG Frame (matching reference image) */}
          <div className="relative">
            <svg
              className="w-[340px] sm:w-[480px] md:w-[620px] lg:w-[700px] h-auto drop-shadow-[0_20px_40px_rgba(234,179,8,0.5)]"
              viewBox="0 0 600 480"
              fill="none"
            >
              <defs>
                <linearGradient id="shieldGoldBorder" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fffbeb" />
                  <stop offset="20%" stopColor="#fef08a" />
                  <stop offset="45%" stopColor="#eab308" />
                  <stop offset="70%" stopColor="#ca8a04" />
                  <stop offset="100%" stopColor="#713f12" />
                </linearGradient>

                <linearGradient id="shieldInnerGlow" x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="#4c1d95" stopOpacity="0.9" />
                  <stop offset="50%" stopColor="#2e1065" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#1e0b38" stopOpacity="1" />
                </linearGradient>

                <filter id="goldShine">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Outer Golden 3D Shield Rim */}
              <path
                d="M 300 20 L 520 85 C 520 280 440 400 300 460 C 160 400 80 280 80 85 Z"
                fill="url(#shieldGoldBorder)"
                stroke="#fde047"
                strokeWidth="4"
              />

              {/* Inner Recessed Dark Purple Shield Body */}
              <path
                d="M 300 38 L 498 96 C 498 268 426 376 300 432 C 174 376 102 268 102 96 Z"
                fill="url(#shieldInnerGlow)"
                stroke="#a16207"
                strokeWidth="5"
              />

              {/* Decorative Inner Golden Rim Wire */}
              <path
                d="M 300 52 L 480 106 C 480 255 415 355 300 410 C 185 355 120 255 120 106 Z"
                fill="none"
                stroke="#facc15"
                strokeWidth="2"
                strokeDasharray="6 4"
                opacity="0.8"
              />

              {/* Star Flares on Shield Corners */}
              <polygon points="300,10 304,22 316,26 304,30 300,42 296,30 284,26 296,22" fill="#fff" />
              <polygon points="520,80 523,87 531,90 523,93 520,100 517,93 509,90 517,87" fill="#fff" />
              <polygon points="80,80 83,87 91,90 83,93 80,100 77,93 69,90 77,87" fill="#fff" />
            </svg>

            {/* Content layered directly over the shield */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pt-2 sm:pt-4">
              {/* Crown / Stars Header */}
              <div className="flex items-center gap-3 mb-1">
                <span className="text-yellow-300 text-lg sm:text-2xl animate-pulse">★</span>
                <span className="text-yellow-200 text-2xl sm:text-3xl animate-bounce">👑</span>
                <span className="text-yellow-300 text-lg sm:text-2xl animate-pulse">★</span>
              </div>

              {/* BIG 3D METALLIC GOLD LETTERS: "WELCOME" */}
              <h1 className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-black uppercase tracking-tight casino-3d-gold transform hover:scale-105 transition-transform duration-300 py-1">
                WELCOME
              </h1>

              {/* RED SATIN 3D CURVED RIBBON: "TEST UR LUCK" */}
              <div className="relative mt-2 sm:mt-4">
                {/* Ribbon tails on left & right */}
                <div className="absolute -left-6 sm:-left-8 top-1/2 -translate-y-1/2 w-8 h-10 bg-red-800 skew-y-12 -z-10 rounded-l-md border-t border-b border-yellow-400" />
                <div className="absolute -right-6 sm:-right-8 top-1/2 -translate-y-1/2 w-8 h-10 bg-red-800 -skew-y-12 -z-10 rounded-r-md border-t border-b border-yellow-400" />

                {/* Main Ribbon Center */}
                <div className="casino-ribbon-red px-6 sm:px-12 py-2 sm:py-3 rounded-full border-2 border-yellow-400/90 shadow-2xl relative overflow-hidden group">
                  {/* Ribbon Light Shimmer */}
                  <div className="absolute inset-0 w-1/3 bg-white/30 animate-shimmer-sweep pointer-events-none" />

                  <span className="relative text-xl sm:text-3xl md:text-4xl font-black tracking-widest text-white uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] flex items-center gap-2.5">
                    <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-300 animate-spin" />
                    TEST UR LUCK
                    <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-300 animate-spin" />
                  </span>
                </div>
              </div>

              {/* Slot Machine Reels & Badges */}
              <div className="mt-3 sm:mt-5 flex items-center gap-2 sm:gap-3 bg-black/60 backdrop-blur-md px-4 sm:px-6 py-1.5 sm:py-2 rounded-xl border border-yellow-500/50 shadow-inner">
                <div className="flex items-center gap-1.5 font-mono font-black text-sm sm:text-base text-yellow-400">
                  <span className="bg-slate-900 border border-yellow-500/40 px-2 py-0.5 rounded shadow">7</span>
                  <span className="bg-slate-900 border border-yellow-500/40 px-2 py-0.5 rounded shadow">7</span>
                  <span className="bg-slate-900 border border-yellow-500/40 px-2 py-0.5 rounded shadow">7</span>
                </div>
                <div className="h-4 w-px bg-yellow-500/40" />
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-amber-200">
                  CRICKET CASINO &amp; BETTING
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 7. Bottom 5-Second Progress Meter & Stage Indicator */}
        <div className="mt-6 sm:mt-10 w-full max-w-md sm:max-w-lg space-y-2.5">
          {/* Animated Stage Message */}
          <div className="flex items-center justify-between text-xs sm:text-sm font-black tracking-wider text-yellow-300">
            <span className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-400 animate-bounce" />
              {stageText}
            </span>
            <span className="font-mono bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded-md border border-yellow-500/30">
              {timeLeft}s
            </span>
          </div>

          {/* Golden Loading Bar */}
          <div className="relative h-4 sm:h-5 bg-black/80 rounded-full border-2 border-yellow-500/60 p-0.5 shadow-2xl overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300 transition-all duration-75 relative shadow-[0_0_15px_rgba(250,204,21,0.8)]"
              style={{ width: `${progress}%` }}
            >
              {/* Shimmer on progress bar */}
              <div className="absolute inset-0 bg-white/40 animate-shimmer-sweep" />
            </div>
          </div>

          <p className="text-[11px] sm:text-xs text-yellow-200/70 text-center font-medium">
            Entering the high-stakes betting &amp; casino arena • Fasten your seatbelt!
          </p>
        </div>
      </div>
    </div>
  );
}
