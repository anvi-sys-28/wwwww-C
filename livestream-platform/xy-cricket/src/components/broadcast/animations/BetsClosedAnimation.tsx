import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBroadcast } from '../BroadcastContext';
import { XYBetChip3D } from '../elements/XYBetChip3D';
import { Lock } from 'lucide-react';
import '../styles/broadcast.css';

export function BetsClosedAnimation() {
  const { currentPhase } = useBroadcast();

  const showBackground = currentPhase !== 'idle';
  const showBranding = currentPhase !== 'idle' && currentPhase !== 'entrance';
  const showAnnouncement =
    currentPhase === 'announcement' || currentPhase === 'hold' || currentPhase === 'exit';

  return (
    <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center overflow-hidden select-none pointer-events-none z-[45]">
      {/* LAYER 1: DARK RED/AMBER ATMOSPHERE */}
      <AnimatePresence>
        {showBackground && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-[2px]"
          >
            {/* Center Crimson Radial Aura */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 70% 60% at 50% 50%, rgba(239, 68, 68, 0.28) 0%, rgba(245, 158, 11, 0.08) 50%, transparent 75%)',
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black pointer-events-none" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 2: DIAGONAL RED/AMBER LASER RAYS */}
      <AnimatePresence>
        {showBackground && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 pointer-events-none overflow-hidden"
          >
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[160%] h-[2.5px] bg-gradient-to-r from-transparent via-[#ef4444] to-transparent transform -rotate-[35deg]"
              style={{ boxShadow: '0 0 15px #ef4444, 0 0 30px rgba(239, 68, 68, 0.6)' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 3: 3D CHIPS */}
      <AnimatePresence>
        {showBranding && (
          <>
            <motion.div
              initial={{ x: -80, opacity: 0, scale: 0.8 }}
              animate={{ x: 0, opacity: 1, scale: 1 }}
              exit={{ x: -60, opacity: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="absolute left-[4%] sm:left-[8%] top-[50%] -translate-y-1/2 pointer-events-none"
            >
              <XYBetChip3D size={115} rotateZ={-15} blur={0} />
            </motion.div>

            <motion.div
              initial={{ x: 80, opacity: 0, scale: 0.8 }}
              animate={{ x: 0, opacity: 1, scale: 1 }}
              exit={{ x: 60, opacity: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="absolute right-[4%] sm:right-[8%] top-[50%] -translate-y-1/2 pointer-events-none"
            >
              <XYBetChip3D size={115} rotateZ={15} blur={0} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* LAYER 4: BRANDING (XY BET) */}
      <AnimatePresence>
        {showBranding && (
          <motion.div
            initial={{ y: -20, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -15, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex flex-col items-center mb-3 pointer-events-none"
          >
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
            <div className="flex flex-col items-center mt-1">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.4em] text-white/90">
                LIVE CASINO
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 5: MAIN ANNOUNCEMENT ("BETS CLOSED") */}
      <AnimatePresence>
        {showAnnouncement && (
          <motion.div
            initial={{ scale: 0.85, y: 25, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 15, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-20 flex flex-col items-center w-full px-4 max-w-[850px]"
          >
            {/* Stadium Capsule with Crimson/Red Glowing Border */}
            <div
              className="relative w-full max-w-[660px] px-6 sm:px-10 py-3.5 sm:py-4 rounded-full bg-[#12080a]/95 backdrop-blur-md border-2 border-red-500 shadow-[0_0_35px_rgba(239,68,68,0.7)] flex items-center justify-center overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-b from-white/12 via-transparent to-black/40 pointer-events-none rounded-full" />
              <div className="relative z-10 flex items-center justify-center gap-3 sm:gap-4 flex-wrap text-center">
                <div className="w-8 h-8 rounded-full bg-red-950 border border-red-500/80 flex items-center justify-center text-red-400 shadow-md">
                  <Lock className="w-4 h-4 stroke-[2.5]" />
                </div>
                <span className="font-black italic text-3xl sm:text-5xl md:text-[52px] tracking-wide uppercase text-white drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)]">
                  BETS
                </span>
                <span className="font-black italic text-3xl sm:text-5xl md:text-[52px] tracking-tight uppercase text-red-500 drop-shadow-[0_0_25px_rgba(239,68,68,0.95)]">
                  CLOSED
                </span>
              </div>
            </div>

            {/* Subtitle / Lock Indicator */}
            <div className="mt-2 flex items-center gap-2 px-4 py-1 rounded-full bg-black/85 border border-red-500/40 shadow-lg">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-300">
                NO MORE BETS ACCEPTED
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
