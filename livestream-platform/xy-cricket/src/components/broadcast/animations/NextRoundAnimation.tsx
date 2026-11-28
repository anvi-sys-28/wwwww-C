import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBroadcast } from '../BroadcastContext';
import { XYBetChip3D } from '../elements/XYBetChip3D';
import { Sparkles, Zap } from 'lucide-react';
import '../styles/broadcast.css';

export function NextRoundAnimation() {
  const { currentPhase } = useBroadcast();

  const showBackground = currentPhase !== 'idle';
  const showBranding = currentPhase !== 'idle' && currentPhase !== 'entrance';
  const showAnnouncement =
    currentPhase === 'announcement' || currentPhase === 'hold' || currentPhase === 'exit';

  return (
    <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center overflow-hidden select-none pointer-events-none z-[45]">
      {/* LAYER 1: ELECTRIC CYAN & GOLD ATMOSPHERE */}
      <AnimatePresence>
        {showBackground && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 bg-black/85 backdrop-blur-[2px]"
          >
            {/* Dual Color Radial Aura: Gold Center with Cyan Rim Flare */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle 500px at 50% 50%, rgba(255, 214, 0, 0.28) 0%, rgba(56, 189, 248, 0.12) 50%, transparent 75%)',
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black pointer-events-none" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 2: HORIZONTAL HIGH-VOLTAGE LASER SLASHES */}
      <AnimatePresence>
        {showBackground && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 pointer-events-none overflow-hidden"
          >
            {/* Top Cyan Light Streak */}
            <div
              className="absolute top-[35%] left-0 w-full h-[1.5px] bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent"
              style={{ boxShadow: '0 0 10px #38bdf8, 0 0 20px #38bdf8' }}
            />
            {/* Bottom Gold Light Streak */}
            <div
              className="absolute top-[65%] left-0 w-full h-[1.5px] bg-gradient-to-r from-transparent via-[#FFD600] to-transparent"
              style={{ boxShadow: '0 0 10px #FFD600, 0 0 20px #FFD600' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 3: 3D CHIPS WITH HIGH-VOLTAGE GLOW */}
      <AnimatePresence>
        {showBranding && (
          <>
            <motion.div
              initial={{ x: -100, scale: 0.7, opacity: 0 }}
              animate={{ x: 0, scale: 1, opacity: 1 }}
              exit={{ x: -80, opacity: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="absolute left-[5%] top-[45%] -translate-y-1/2 pointer-events-none"
            >
              <XYBetChip3D size={120} rotateZ={-18} blur={0} />
            </motion.div>

            <motion.div
              initial={{ x: 100, scale: 0.7, opacity: 0 }}
              animate={{ x: 0, scale: 1, opacity: 1 }}
              exit={{ x: 80, opacity: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="absolute right-[5%] top-[45%] -translate-y-1/2 pointer-events-none"
            >
              <XYBetChip3D size={120} rotateZ={18} blur={0} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* LAYER 4: BRANDING (XY BET) */}
      <AnimatePresence>
        {showBranding && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0, y: -20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex flex-col items-center mb-3 pointer-events-none"
          >
            <div className="flex items-center gap-2">
              <span className="text-3xl sm:text-4xl font-black italic tracking-tighter text-white drop-shadow-[0_2px_10px_rgba(255,255,255,0.4)]">
                XY
              </span>
              <div className="bg-[#FFD600] text-black px-2.5 py-0.5 rounded shadow-[0_0_15px_rgba(255,214,0,0.8)]">
                <span className="font-black italic text-xl sm:text-2xl leading-none">BET</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 5: MAIN ANNOUNCEMENT: ANGULAR CYBER SHIELD ("NEXT ROUND") */}
      <AnimatePresence>
        {showAnnouncement && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-20 flex flex-col items-center w-full px-4 max-w-[800px]"
          >
            {/* Angular Box with Dual Gold & Cyan Borders */}
            <div
              className="relative px-8 sm:px-14 py-4 sm:py-5 rounded-2xl bg-gradient-to-b from-[#14151b]/95 to-[#08090c]/98 border-2 border-[#FFD600] shadow-[0_0_40px_rgba(255,214,0,0.5),inset_0_0_20px_rgba(56,189,248,0.2)] flex flex-col items-center justify-center overflow-hidden"
            >
              {/* Corner Tech Accents */}
              <div className="absolute top-1 left-2 text-[9px] font-mono font-bold text-[#38bdf8] flex items-center gap-1">
                <Zap className="w-3 h-3 text-[#FFD600] fill-[#FFD600]" />
                <span>NEW CYCLE</span>
              </div>
              <div className="absolute top-1 right-2 text-[9px] font-mono font-bold text-[#FFD600] flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>LIVE IN-PLAY</span>
              </div>

              {/* Title: NEXT ROUND */}
              <div className="flex items-center gap-3 my-1">
                <span className="font-black italic text-4xl sm:text-6xl md:text-[64px] tracking-wider uppercase text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
                  NEXT
                </span>
                <span className="font-black italic text-4xl sm:text-6xl md:text-[64px] tracking-tight uppercase text-[#FFD600] drop-shadow-[0_0_30px_rgba(255,214,0,0.95)]">
                  ROUND
                </span>
              </div>

              {/* Action Pill: PLACE YOUR BETS */}
              <div className="mt-1 px-5 py-1 rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 text-black font-black text-xs sm:text-sm uppercase tracking-widest shadow-[0_0_20px_rgba(16,185,129,0.7)] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-black animate-ping" />
                <span>BETS OPEN NOW</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
