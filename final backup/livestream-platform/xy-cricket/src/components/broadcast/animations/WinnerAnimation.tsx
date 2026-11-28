import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBroadcast } from '../BroadcastContext';
import { XYBetChip3D } from '../elements/XYBetChip3D';
import { Trophy, Sparkles, Flame, Coins } from 'lucide-react';
import '../styles/broadcast.css';

export function WinnerAnimation() {
  const { currentPhase, activeBroadcast } = useBroadcast();
  const payload = activeBroadcast?.payload || {};
  const winAmount = payload.amount ?? payload.winAmount ?? 10000;
  const multiplier = payload.multiplier ?? '36x';
  const winningNumber = payload.winningNumber ?? 22;

  // Phase visibility flags
  const showBackground = currentPhase !== 'idle';
  const showBranding = currentPhase !== 'idle' && currentPhase !== 'entrance';
  const showAnnouncement =
    currentPhase === 'announcement' || currentPhase === 'hold' || currentPhase === 'exit';

  return (
    <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center overflow-hidden select-none pointer-events-none z-[45]">
      {/* LAYER 1: RADIANT EMERALD & GOLD JACKPOT ATMOSPHERE */}
      <AnimatePresence>
        {showBackground && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 bg-black/85 backdrop-blur-[3px]"
          >
            {/* Blazing Gold & Emerald Radial Sunburst */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 80% 70% at 50% 50%, rgba(255, 214, 0, 0.32) 0%, rgba(16, 185, 129, 0.22) 40%, rgba(0, 0, 0, 0.85) 80%)',
              }}
            />
            {/* Rotating Starburst God-Rays */}
            <div
              className="absolute inset-0 opacity-20 pointer-events-none animate-spin"
              style={{
                animationDuration: '25s',
                background:
                  'repeating-conic-gradient(from 0deg, rgba(255, 214, 0, 0.3) 0deg 15deg, transparent 15deg 30deg)',
              }}
            />
            {/* Edge Vignette */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black pointer-events-none" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 2: EXPLOSIVE GOLDEN LASER RAYS & CONFETTI SPARKS */}
      <AnimatePresence>
        {showBackground && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 pointer-events-none overflow-hidden"
          >
            {/* Diagonal Slicing Gold Ray */}
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[180%] h-[3px] bg-gradient-to-r from-transparent via-[#FFD600] to-transparent transform -rotate-[30deg]"
              style={{ boxShadow: '0 0 20px #FFD600, 0 0 40px #FFD600' }}
            />
            {/* Symmetrical Emerald Ray */}
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[180%] h-[2px] bg-gradient-to-r from-transparent via-[#10b981] to-transparent transform rotate-[30deg]"
              style={{ boxShadow: '0 0 15px #10b981, 0 0 30px #10b981' }}
            />

            {/* Floating Golden Sparks / Coin Embers */}
            <div className="absolute inset-0">
              {[
                { left: '20%', top: '25%', delay: '0.1s', size: 'w-2 h-2' },
                { left: '80%', top: '22%', delay: '0.3s', size: 'w-2.5 h-2.5' },
                { left: '15%', top: '65%', delay: '0.5s', size: 'w-2 h-2' },
                { left: '85%', top: '68%', delay: '0.2s', size: 'w-3 h-3' },
                { left: '50%', top: '15%', delay: '0.4s', size: 'w-1.5 h-1.5' },
                { left: '35%', top: '75%', delay: '0.6s', size: 'w-2 h-2' },
                { left: '65%', top: '78%', delay: '0.2s', size: 'w-2 h-2' },
              ].map((p, idx) => (
                <div
                  key={idx}
                  className={`absolute ${p.size} rounded-full bg-[#FFD600] shadow-[0_0_12px_#FFD600] broadcast-particle`}
                  style={{
                    left: p.left,
                    top: p.top,
                    animationDelay: p.delay,
                  }}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 3: 3D DANCING GOLD CHIPS */}
      <AnimatePresence>
        {showBranding && (
          <>
            <motion.div
              initial={{ x: -110, scale: 0.6, rotate: -35, opacity: 0 }}
              animate={{ x: 0, scale: 1, rotate: -15, opacity: 1 }}
              exit={{ x: -90, opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="absolute left-[3%] sm:left-[6%] top-[50%] -translate-y-1/2 pointer-events-none"
            >
              <XYBetChip3D size={130} rotateZ={-15} blur={0} />
            </motion.div>

            <motion.div
              initial={{ x: 110, scale: 0.6, rotate: 35, opacity: 0 }}
              animate={{ x: 0, scale: 1, rotate: 15, opacity: 1 }}
              exit={{ x: 90, opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="absolute right-[3%] sm:right-[6%] top-[50%] -translate-y-1/2 pointer-events-none"
            >
              <XYBetChip3D size={130} rotateZ={15} blur={0} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* LAYER 4: GRAND BRANDING & TROPHY BADGE */}
      <AnimatePresence>
        {showBranding && (
          <motion.div
            initial={{ y: -30, opacity: 0, scale: 0.85 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex flex-col items-center mb-2 pointer-events-none"
          >
            <div className="flex items-center gap-2 px-4 py-1 rounded-full bg-gradient-to-r from-amber-500/20 via-yellow-400/30 to-amber-500/20 border border-amber-400/50 shadow-[0_0_20px_rgba(255,214,0,0.4)] mb-2">
              <Trophy className="w-4 h-4 text-[#FFD600] animate-bounce" />
              <span className="text-xs font-black tracking-widest text-[#FFD600] uppercase">
                WINNER CELEBRATION
              </span>
              <Sparkles className="w-4 h-4 text-emerald-400" />
            </div>

            <div className="flex items-center justify-center">
              <span className="text-4xl sm:text-5xl font-black italic tracking-tighter text-white drop-shadow-[0_2px_12px_rgba(255,255,255,0.45)]">
                XY
              </span>
              <div className="bg-[#FFD600] text-black px-3 py-1 ml-2.5 rounded-xl shadow-[0_0_25px_rgba(255,214,0,0.9)] flex items-center justify-center">
                <span className="font-black italic text-2xl sm:text-3xl tracking-tight leading-none text-black">
                  BET
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 5: MAIN JACKPOT ANNOUNCEMENT ("BIG WIN / CONGRATULATIONS") */}
      <AnimatePresence>
        {showAnnouncement && (
          <motion.div
            initial={{ scale: 0.75, y: 30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, y: 15, opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-20 flex flex-col items-center w-full px-4 max-w-[850px]"
          >
            {/* Golden Stadium Capsule */}
            <div
              className="relative w-full max-w-[720px] px-8 sm:px-12 py-4 sm:py-5 rounded-3xl bg-gradient-to-b from-[#161204]/95 via-[#0e0c06]/98 to-[#050505]/98 border-2 border-[#FFD600] shadow-[0_0_50px_rgba(255,214,0,0.8),inset_0_0_25px_rgba(255,214,0,0.3)] flex flex-col items-center justify-center overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-b from-white/15 via-transparent to-black/50 pointer-events-none" />

              {/* Title: BIG WIN */}
              <div className="relative z-10 flex items-center justify-center gap-3 text-center">
                <span className="font-black italic text-4xl sm:text-6xl md:text-[68px] tracking-wide uppercase broadcast-shimmer-text drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)]">
                  BIG
                </span>
                <span className="font-black italic text-4xl sm:text-6xl md:text-[68px] tracking-tight uppercase text-[#FFD600] drop-shadow-[0_0_35px_rgba(255,214,0,0.95)]">
                  WIN!
                </span>
              </div>

              {/* Payout Display with Neon Emerald / Gold Glow */}
              <div className="relative z-10 mt-1 flex items-center gap-3 px-6 py-1.5 rounded-2xl bg-black/80 border border-emerald-400/60 shadow-[0_0_25px_rgba(16,185,129,0.5)]">
                <Coins className="w-5 h-5 text-[#FFD600] animate-spin" style={{ animationDuration: '4s' }} />
                <span className="font-black text-2xl sm:text-4xl tracking-tight text-emerald-400 drop-shadow-[0_0_15px_rgba(16,185,129,0.9)]">
                  + ₹{Number(winAmount).toLocaleString('en-IN')}
                </span>
                <div className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-[11px] font-black text-amber-300">
                  {multiplier}
                </div>
              </div>

              {/* Sub-badge: Winning Number */}
              <div className="relative z-10 mt-2 flex items-center gap-2 text-xs font-bold text-neutral-300">
                <span>POCKET:</span>
                <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-red-600 to-red-800 text-white font-black shadow-md">
                  #{winningNumber}
                </span>
                <span className="text-[#FFD600] uppercase tracking-wider font-extrabold flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 fill-[#FFD600]" /> PURE VICTORY
                </span>
              </div>
            </div>

            {/* Glowing Reflective Pedestal */}
            <div className="relative -mt-3 w-[560px] h-[45px] flex items-center justify-center pointer-events-none">
              <div
                className="w-full h-full rounded-full opacity-70"
                style={{
                  background:
                    'radial-gradient(ellipse 65% 55% at 50% 50%, rgba(255, 214, 0, 0.45) 0%, rgba(16, 185, 129, 0.2) 50%, transparent 80%)',
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
