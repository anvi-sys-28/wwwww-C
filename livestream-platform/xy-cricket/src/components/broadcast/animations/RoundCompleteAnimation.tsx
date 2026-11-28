import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBroadcast } from '../BroadcastContext';
import { XYBetChip3D } from '../elements/XYBetChip3D';
import { getNumberColor } from '@/lib/roulette/rouletteEngine';
import '../styles/broadcast.css';

export function RoundCompleteAnimation() {
  const { currentPhase, activeBroadcast } = useBroadcast();
  const winningNumber = activeBroadcast?.payload?.winningNumber ?? 22;
  const color = getNumberColor(winningNumber);

  // Phase visibility flags
  const showBackground = currentPhase !== 'idle';
  const showBranding = currentPhase !== 'idle' && currentPhase !== 'entrance';
  const showAnnouncement =
    currentPhase === 'announcement' || currentPhase === 'hold' || currentPhase === 'exit';

  let numBg = 'bg-[#18181b] border-white/20';
  if (color === 'red') numBg = 'bg-gradient-to-b from-red-600 to-red-800 border-red-400';
  if (color === 'green') numBg = 'bg-gradient-to-b from-emerald-600 to-emerald-800 border-emerald-400';

  return (
    <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center overflow-hidden select-none pointer-events-none z-[45]">
      {/* LAYER 1: DARK CINEMATIC BACKDROP */}
      <AnimatePresence>
        {showBackground && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="absolute inset-0 bg-black/80 backdrop-blur-[2px]"
          >
            {/* Center Golden Radial Aura */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 70% 60% at 50% 50%, rgba(255, 214, 0, 0.25) 0%, rgba(245, 184, 0, 0.08) 45%, transparent 75%)',
              }}
            />
            {/* Edge Vignette */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/85 pointer-events-none" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 2: GOLDEN DIAGONAL LIGHT BEAMS & PARTICLES */}
      <AnimatePresence>
        {showBackground && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0 pointer-events-none overflow-hidden"
          >
            {/* Diagonal Laser Beam */}
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[160%] h-[2.5px] bg-gradient-to-r from-transparent via-[#FFD600] to-transparent transform -rotate-[35deg] broadcast-diagonal-ray"
              style={{
                boxShadow: '0 0 12px #FFD600, 0 0 25px rgba(255, 214, 0, 0.6)',
              }}
            />
            {/* Floating Embers */}
            <div className="absolute inset-0">
              {[
                { left: '25%', top: '30%', delay: '0s', size: 'w-1.5 h-1.5' },
                { left: '75%', top: '25%', delay: '0.4s', size: 'w-2 h-2' },
                { left: '45%', top: '18%', delay: '0.8s', size: 'w-1 h-1' },
                { left: '32%', top: '68%', delay: '0.2s', size: 'w-1.5 h-1.5' },
                { left: '70%', top: '72%', delay: '0.6s', size: 'w-2 h-2' },
              ].map((p, idx) => (
                <div
                  key={idx}
                  className={`absolute ${p.size} rounded-full bg-[#FFD600] shadow-[0_0_8px_#FFD600] broadcast-particle`}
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

      {/* LAYER 3: 3D FLOATING CASINO CHIPS */}
      <AnimatePresence>
        {showBranding && (
          <>
            <motion.div
              initial={{ x: -70, opacity: 0, scale: 0.8, rotate: -25 }}
              animate={{ x: 0, opacity: 1, scale: 1, rotate: -15 }}
              exit={{ x: -50, opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="absolute left-[3%] sm:left-[6%] top-[54%] -translate-y-1/2 pointer-events-none"
            >
              <XYBetChip3D size={125} rotateZ={-15} blur={0} />
            </motion.div>

            <motion.div
              initial={{ x: 60, y: -30, opacity: 0, scale: 0.75, rotate: 45 }}
              animate={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 32 }}
              exit={{ x: 40, y: -20, opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
              className="absolute right-[12%] sm:right-[16%] top-[30%] pointer-events-none"
            >
              <XYBetChip3D size={92} rotateZ={32} blur={0.6} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* LAYER 4: BRANDING (XY BET + LIVE CASINO) */}
      <AnimatePresence>
        {showBranding && (
          <motion.div
            initial={{ y: -25, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -15, opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex flex-col items-center mb-3 pointer-events-none"
          >
            {/* Wordmark */}
            <div className="relative flex items-center justify-center">
              <span className="text-4xl sm:text-5xl font-black italic tracking-tighter text-white drop-shadow-[0_2px_12px_rgba(255,255,255,0.45)]">
                XY
              </span>
              <div className="bg-[#FFD600] text-black px-3 py-1 ml-2.5 rounded-lg shadow-[0_0_20px_rgba(255,214,0,0.85)] flex items-center justify-center">
                <span className="font-black italic text-2xl sm:text-3xl tracking-tight leading-none text-black">
                  BET
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center mt-1.5">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.4em] text-white/90">
                LIVE CASINO
              </span>
              <div className="w-32 h-[1px] bg-gradient-to-r from-transparent via-[#FFD600] to-transparent mt-1" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 5: MAIN ANNOUNCEMENT ("ROUND COMPLETE") */}
      <AnimatePresence>
        {showAnnouncement && (
          <motion.div
            initial={{ scale: 0.85, y: 30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 15, opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-20 flex flex-col items-center w-full px-4 max-w-[850px]"
          >
            {/* Stadium Capsule */}
            <div className="relative w-full max-w-[680px] px-6 sm:px-10 py-3.5 sm:py-4 rounded-full bg-[#0c0d12]/95 backdrop-blur-md border-2 border-[#FFD600] broadcast-gold-border flex items-center justify-center shadow-2xl overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-white/12 via-transparent to-black/40 pointer-events-none rounded-full" />
              <div className="relative z-10 flex items-baseline justify-center gap-2.5 sm:gap-4 flex-wrap text-center">
                <span className="font-black italic text-3xl sm:text-5xl md:text-[54px] tracking-wide uppercase broadcast-shimmer-text drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)]">
                  ROUND
                </span>
                <span className="font-black italic text-3xl sm:text-5xl md:text-[54px] tracking-tight uppercase text-[#FFD600] drop-shadow-[0_0_25px_rgba(255,214,0,0.95)]">
                  COMPLETE
                </span>
              </div>
            </div>

            {/* Winning Number Reveal & Reflective Laser Stage */}
            <div className="relative -mt-2 sm:-mt-3 w-[500px] sm:w-[620px] h-[45px] sm:h-[55px] flex items-center justify-center pointer-events-none">
              <div
                className="w-full h-full rounded-[100%] border border-[#FFD600]/60 bg-gradient-to-b from-[#FFD600]/30 via-[#F5B800]/10 to-transparent blur-[0.5px]"
                style={{
                  boxShadow: '0 0 30px rgba(255, 214, 0, 0.5), inset 0 0 15px rgba(255, 214, 0, 0.3)',
                }}
              />
              <div
                className="absolute inset-x-0 h-[2.5px] bg-gradient-to-r from-transparent via-[#FFF2A3] to-transparent broadcast-stage-beam"
                style={{
                  boxShadow: '0 0 15px #FFD600, 0 0 30px #FFD600',
                }}
              />
              <div className="absolute flex items-center gap-2 px-4 py-1 rounded-full bg-black/90 border border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.6)]">
                <span className="text-[11px] font-black uppercase tracking-wider text-neutral-300">WINNING POCKET</span>
                <span className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-black text-white ${numBg}`}>
                  {winningNumber}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
