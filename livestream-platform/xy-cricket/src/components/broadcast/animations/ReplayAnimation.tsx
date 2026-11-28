import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBroadcast } from '../BroadcastContext';
import { XYBetChip3D } from '../elements/XYBetChip3D';
import { Play, Video, Rewind, Radio } from 'lucide-react';
import '../styles/broadcast.css';

export function ReplayAnimation() {
  const { currentPhase } = useBroadcast();

  const showBackground = currentPhase !== 'idle';
  const showBranding = currentPhase !== 'idle' && currentPhase !== 'entrance';
  const showAnnouncement =
    currentPhase === 'announcement' || currentPhase === 'hold' || currentPhase === 'exit';

  return (
    <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center overflow-hidden select-none pointer-events-none z-[45]">
      {/* LAYER 1: TV BROADCAST STUDIO DARKROOM & SCANLINES */}
      <AnimatePresence>
        {showBackground && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-black/85 backdrop-blur-[2px]"
          >
            {/* Cyan Broadcast Radial Flare */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 75% 65% at 50% 50%, rgba(56, 189, 248, 0.25) 0%, rgba(14, 165, 233, 0.08) 45%, transparent 75%)',
              }}
            />
            {/* TV Scanline Pattern */}
            <div
              className="absolute inset-0 opacity-15 pointer-events-none"
              style={{
                backgroundImage: 'repeating-linear-gradient(0deg, #000, #000 2px, transparent 2px, transparent 4px)',
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 2: BROADCAST RECORDING BUGS & VELOCITY STREAKS */}
      <AnimatePresence>
        {showBackground && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 pointer-events-none overflow-hidden"
          >
            {/* Top-Left Live Recording Bug */}
            <div className="absolute top-8 left-10 flex items-center gap-2 px-3 py-1 rounded bg-black/80 border border-red-500/60 shadow-lg">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
              <Radio className="w-3.5 h-3.5 text-red-500" />
              <span className="font-mono text-xs font-bold text-red-400 tracking-wider">
                ● REC / SLOW-MOTION
              </span>
            </div>

            {/* Horizontal High-Speed Optical Flare */}
            <div
              className="absolute top-1/2 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent"
              style={{ boxShadow: '0 0 15px #38bdf8, 0 0 30px #38bdf8' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 3: 3D XY BET CHIPS */}
      <AnimatePresence>
        {showBranding && (
          <>
            <motion.div
              initial={{ x: -90, scale: 0.7, opacity: 0 }}
              animate={{ x: 0, scale: 1, opacity: 1 }}
              exit={{ x: -70, opacity: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="absolute left-[4%] sm:left-[7%] top-[50%] -translate-y-1/2 pointer-events-none"
            >
              <XYBetChip3D size={115} rotateZ={-20} blur={0} />
            </motion.div>

            <motion.div
              initial={{ x: 90, scale: 0.7, opacity: 0 }}
              animate={{ x: 0, scale: 1, opacity: 1 }}
              exit={{ x: 70, opacity: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="absolute right-[4%] sm:right-[7%] top-[50%] -translate-y-1/2 pointer-events-none"
            >
              <XYBetChip3D size={115} rotateZ={20} blur={0} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* LAYER 4: BRANDING (XY BET) */}
      <AnimatePresence>
        {showBranding && (
          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: -20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="relative z-10 flex flex-col items-center mb-3 pointer-events-none"
          >
            <div className="flex items-center gap-2">
              <span className="text-3xl sm:text-4xl font-black italic tracking-tighter text-white">XY</span>
              <div className="bg-[#FFD600] text-black px-2.5 py-0.5 rounded shadow-[0_0_15px_rgba(255,214,0,0.8)]">
                <span className="font-black italic text-xl sm:text-2xl leading-none">BET</span>
              </div>
            </div>
            <span className="text-[10px] uppercase font-bold tracking-[0.35em] text-[#38bdf8] mt-1">
              BROADCAST REPLAY
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 5: MAIN ANNOUNCEMENT ("INSTANT REPLAY") */}
      <AnimatePresence>
        {showAnnouncement && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-20 flex flex-col items-center w-full px-4 max-w-[800px]"
          >
            {/* High-Tech Angled Stadium Box */}
            <div
              className="relative px-8 sm:px-14 py-4 sm:py-5 rounded-2xl bg-gradient-to-b from-[#0a101d]/95 to-[#04060a]/98 border-2 border-[#38bdf8] shadow-[0_0_40px_rgba(56,189,248,0.7),inset_0_0_20px_rgba(56,189,248,0.2)] flex flex-col items-center justify-center overflow-hidden"
            >
              <div className="flex items-center gap-2 mb-1 text-[11px] font-mono font-bold text-[#38bdf8]">
                <Rewind className="w-3.5 h-3.5" />
                <span>BALL DROP HIGHLIGHT</span>
                <Play className="w-3.5 h-3.5 fill-[#38bdf8]" />
              </div>

              {/* Title: INSTANT REPLAY */}
              <div className="flex items-center gap-3 my-1">
                <span className="font-black italic text-4xl sm:text-6xl md:text-[64px] tracking-wider uppercase text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
                  INSTANT
                </span>
                <span className="font-black italic text-4xl sm:text-6xl md:text-[64px] tracking-tight uppercase text-[#38bdf8] drop-shadow-[0_0_30px_rgba(56,189,248,0.95)]">
                  REPLAY
                </span>
              </div>

              {/* Camera Tag */}
              <div className="mt-1 px-4 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-[11px] font-mono font-bold text-cyan-300 flex items-center gap-1.5">
                <Video className="w-3 h-3" />
                <span>HIGH SPEED 120 FPS WHEEL CAM</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
