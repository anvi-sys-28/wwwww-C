import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBroadcast } from '../BroadcastContext';
import { XYBetChip3D } from '../elements/XYBetChip3D';
import '../styles/broadcast.css';

export function BetsOpenAnimation() {
  const { currentPhase } = useBroadcast();

  // Phase visibility flags
  const showBackground = currentPhase !== 'idle';
  const showBranding = currentPhase !== 'idle' && currentPhase !== 'entrance';
  const showAnnouncement =
    currentPhase === 'announcement' || currentPhase === 'hold' || currentPhase === 'exit';

  return (
    <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center overflow-hidden select-none pointer-events-none z-[45]">
      {/* =========================================================================
          LAYER 1: DARK CINEMATIC BACKDROP & ATMOSPHERIC LIGHTING
          ========================================================================= */}
      <AnimatePresence>
        {showBackground && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="absolute inset-0 bg-black/75 backdrop-blur-[2px]"
          >
            {/* Center Golden Radial Aura */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 70% 60% at 50% 50%, rgba(255, 214, 0, 0.22) 0%, rgba(245, 184, 0, 0.08) 45%, transparent 75%)',
              }}
            />

            {/* Subtle Vignette at Edges */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/85 pointer-events-none" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          LAYER 2: GOLDEN LIGHTING EFFECTS, DIAGONAL BEAMS & STAGE PEDESTAL
          ========================================================================= */}
      <AnimatePresence>
        {showBackground && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="absolute inset-0 pointer-events-none overflow-hidden"
          >
            {/* Diagonal Golden Ray 1 (Sharp laser ray from top-right to bottom-left) */}
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[160%] h-[2.5px] bg-gradient-to-r from-transparent via-[#FFD600] to-transparent transform -rotate-[35deg] broadcast-diagonal-ray"
              style={{
                boxShadow: '0 0 12px #FFD600, 0 0 25px rgba(255, 214, 0, 0.6)',
              }}
            />

            {/* Diagonal Golden Ray 2 (Broad soft volumetric light beam) */}
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[160%] h-[75px] bg-gradient-to-r from-transparent via-[#FFD600]/15 to-transparent transform -rotate-[35deg] blur-2xl pointer-events-none"
            />

            {/* Ambient Golden Particles / Floating Embers */}
            <div className="absolute inset-0">
              {[
                { left: '22%', top: '35%', delay: '0s', size: 'w-1.5 h-1.5' },
                { left: '78%', top: '28%', delay: '0.4s', size: 'w-2 h-2' },
                { left: '48%', top: '20%', delay: '0.8s', size: 'w-1 h-1' },
                { left: '35%', top: '65%', delay: '0.2s', size: 'w-1.5 h-1.5' },
                { left: '68%', top: '70%', delay: '0.6s', size: 'w-2 h-2' },
                { left: '85%', top: '60%', delay: '1.0s', size: 'w-1 h-1' },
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

      {/* =========================================================================
          LAYER 3: FLOATING CASINO ELEMENTS (XY BET 3D POKER CHIPS)
          ========================================================================= */}
      <AnimatePresence>
        {showBranding && (
          <>
            {/* Left Flying Chip (Isometric Angle ~30°, Tilted, Crisp Focus) */}
            <motion.div
              initial={{ x: -80, opacity: 0, scale: 0.8, rotate: -25 }}
              animate={{ x: 0, opacity: 1, scale: 1, rotate: -15 }}
              exit={{ x: -60, opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="absolute left-[3%] sm:left-[5%] top-[56%] sm:top-[58%] -translate-y-1/2 pointer-events-none"
            >
              <motion.div
                animate={{ y: [-4, 5, -4], rotate: [-15, -12, -15] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
              >
                <XYBetChip3D size={135} rotateZ={-15} blur={0} />
              </motion.div>
            </motion.div>

            {/* Upper-Right Flying Chip (Flying at ~32°, Golden Glow, Light Depth of Field) */}
            <motion.div
              initial={{ x: 70, y: -40, opacity: 0, scale: 0.75, rotate: 45 }}
              animate={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 32 }}
              exit={{ x: 50, y: -30, opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
              className="absolute right-[14%] sm:right-[18%] top-[30%] sm:top-[34%] pointer-events-none"
            >
              <motion.div
                animate={{ y: [3, -5, 3], rotate: [32, 36, 32] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <XYBetChip3D size={96} rotateZ={32} blur={0.6} />
              </motion.div>
            </motion.div>

            {/* Foreground Out-of-Focus Chip (Bottom-Right, Cinematic Blur bokeh) */}
            <motion.div
              initial={{ opacity: 0, scale: 1.1 }}
              animate={{ opacity: 0.85, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="hidden sm:block absolute right-[2%] bottom-[12%] pointer-events-none"
            >
              <XYBetChip3D size={120} rotateZ={38} blur={4.5} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* =========================================================================
          LAYER 4: MAIN BRANDING & LOGO (XY BET + LIVE CASINO + LENS FLARE ARCS)
          ========================================================================= */}
      <AnimatePresence>
        {showBranding && (
          <motion.div
            initial={{ y: -30, opacity: 0, scale: 0.88 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -20, opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex flex-col items-center mb-3 sm:mb-4 pointer-events-none"
          >
            {/* Curved Golden Lens Flare Arc Trails Framing the Logo */}
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-[460px] sm:w-[580px] h-[130px] pointer-events-none overflow-visible">
              <svg viewBox="0 0 600 140" className="w-full h-full overflow-visible">
                <defs>
                  <linearGradient id="arcGoldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#FFD600" stopOpacity="0" />
                    <stop offset="25%" stopColor="#FFD600" stopOpacity="0.85" />
                    <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
                    <stop offset="75%" stopColor="#FFD600" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#FFD600" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Upper Thin Light Arc */}
                <path
                  d="M 50 110 Q 300 -10 550 110"
                  fill="none"
                  stroke="url(#arcGoldGrad)"
                  strokeWidth="2.2"
                  filter="drop-shadow(0 0 6px #FFD600)"
                />

                {/* Secondary Lower Light Arc */}
                <path
                  d="M 120 125 Q 300 30 480 125"
                  fill="none"
                  stroke="url(#arcGoldGrad)"
                  strokeWidth="1.2"
                  opacity="0.65"
                />

                {/* Central Flare Burst at Apex */}
                <circle cx="300" cy="50" r="3.5" fill="#FFFFFF" filter="drop-shadow(0 0 8px #FFD600)" />
              </svg>
            </div>

            {/* Main XY BET Wordmark */}
            <div className="relative flex items-center justify-center">
              {/* White Metallic Slanted 'XY' */}
              <span className="text-4xl sm:text-5xl md:text-6xl font-black italic tracking-tighter text-white drop-shadow-[0_2px_12px_rgba(255,255,255,0.45)]">
                XY
              </span>

              {/* Bold Yellow Rounded Badge 'BET' */}
              <div className="bg-[#FFD600] text-black px-3 sm:px-4 py-1 sm:py-1.5 ml-2.5 sm:ml-3 rounded-lg sm:rounded-xl shadow-[0_0_20px_rgba(255,214,0,0.85)] flex items-center justify-center">
                <span className="font-black italic text-2xl sm:text-3xl md:text-4xl tracking-tight leading-none text-black">
                  BET
                </span>
              </div>
            </div>

            {/* Subtitle: LIVE CASINO with Golden Flare Divider */}
            <div className="flex flex-col items-center mt-2">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.42em] text-white/95 drop-shadow">
                LIVE CASINO
              </span>

              {/* Elegant Gold Divider with Central Diamond Flare */}
              <div className="relative w-36 sm:w-48 h-[2px] mt-1.5 flex items-center justify-center">
                <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-[#FFD600] to-transparent" />
                <div className="absolute w-2 h-2 bg-[#FFD600] transform rotate-45 shadow-[0_0_8px_#FFD600]" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          LAYER 5: MAIN ANNOUNCEMENT CAPSULE ("BETS OPEN NOW") & REFLECTIVE STAGE
          ========================================================================= */}
      <AnimatePresence>
        {showAnnouncement && (
          <motion.div
            initial={{ scale: 0.85, y: 35, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-20 flex flex-col items-center w-full px-4 max-w-[850px]"
          >
            {/* The Main Stadium Capsule Panel */}
            <div
              className="relative w-full max-w-[680px] sm:max-w-[740px] px-6 sm:px-10 py-3.5 sm:py-4.5 rounded-full bg-[#0c0d12]/92 backdrop-blur-md border-2 border-[#FFD600] broadcast-gold-border flex items-center justify-center shadow-2xl overflow-hidden"
            >
              {/* Internal Glass Sheen / Specular Light Reflection */}
              <div className="absolute inset-0 bg-gradient-to-b from-white/12 via-transparent to-black/40 pointer-events-none rounded-full" />

              {/* Typography: "BETS OPEN NOW" */}
              <div className="relative z-10 flex items-baseline justify-center gap-2.5 sm:gap-4 flex-wrap text-center">
                {/* BETS OPEN in Metallic Silver/White */}
                <span className="font-black italic text-3xl sm:text-5xl md:text-[56px] tracking-wide uppercase broadcast-shimmer-text drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)]">
                  BETS OPEN
                </span>

                {/* NOW in Signature XY BET Yellow */}
                <span className="font-black italic text-3xl sm:text-5xl md:text-[56px] tracking-tight uppercase text-[#FFD600] drop-shadow-[0_0_25px_rgba(255,214,0,0.95)]">
                  NOW
                </span>
              </div>
            </div>

            {/* Glowing Golden Reflective Stage / Pedestal Directly Beneath Capsule */}
            <div className="relative -mt-3 sm:-mt-4 w-[520px] sm:w-[660px] h-[50px] sm:h-[65px] flex items-center justify-center pointer-events-none">
              {/* Elliptical Stage Ring Base */}
              <div
                className="w-full h-full rounded-[100%] border border-[#FFD600]/60 bg-gradient-to-b from-[#FFD600]/30 via-[#F5B800]/10 to-transparent blur-[0.5px]"
                style={{
                  boxShadow: '0 0 35px rgba(255, 214, 0, 0.55), inset 0 0 20px rgba(255, 214, 0, 0.35)',
                }}
              />

              {/* Intense Horizontal Golden Laser Beam Flare across the stage */}
              <div
                className="absolute inset-x-0 h-[2.5px] bg-gradient-to-r from-transparent via-[#FFF2A3] to-transparent broadcast-stage-beam"
                style={{
                  boxShadow: '0 0 15px #FFD600, 0 0 30px #FFD600',
                }}
              />

              {/* Central Diamond Lens Flare Burst */}
              <div className="absolute w-4 h-4 bg-white transform rotate-45 blur-[0.5px] shadow-[0_0_20px_#FFD600,0_0_40px_#FFD600]" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
