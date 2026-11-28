import React from 'react';

/**
 * Realistic Casino Poker Chip SVG (matching red & white casino chips from reference image)
 */
export default function PokerChipSvg({
  color = 'red',
  size = 56,
  className = '',
  style = {}
}) {
  const isRed = color === 'red';
  const mainColor = isRed ? '#dc2626' : '#7c3aed';
  const darkColor = isRed ? '#991b1b' : '#5b21b6';
  const lightColor = isRed ? '#f87171' : '#a78bfa';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`drop-shadow-[0_10px_15px_rgba(0,0,0,0.6)] ${className}`}
      style={style}
    >
      <defs>
        {/* Outer Rim Gradient */}
        <radialGradient id={`chip-rim-${color}`} cx="40%" cy="40%" r="60%">
          <stop offset="0%" stopColor={lightColor} />
          <stop offset="70%" stopColor={mainColor} />
          <stop offset="100%" stopColor={darkColor} />
        </radialGradient>

        {/* Golden Ring Gradient */}
        <linearGradient id={`chip-gold-${color}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#a16207" />
        </linearGradient>

        {/* Center Inset Gradient */}
        <radialGradient id={`chip-center-${color}`} cx="45%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#0f0e26" />
        </radialGradient>
      </defs>

      {/* Main Outer Circle */}
      <circle cx="50" cy="50" r="48" fill={`url(#chip-rim-${color})`} stroke="#111" strokeWidth="1" />

      {/* Outer Dashed White Ring (Authentic Casino Chip Edge Stripes) */}
      <circle
        cx="50"
        cy="50"
        r="44"
        fill="none"
        stroke="#ffffff"
        strokeWidth="6"
        strokeDasharray="10 13"
      />

      {/* Inner Decorative Groove */}
      <circle cx="50" cy="50" r="38" fill="none" stroke={darkColor} strokeWidth="2" />

      {/* Golden Inset Ring */}
      <circle cx="50" cy="50" r="30" fill={`url(#chip-gold-${color})`} stroke="#713f12" strokeWidth="1" />

      {/* Center Dark Crest */}
      <circle cx="50" cy="50" r="23" fill={`url(#chip-center-${color})`} />

      {/* 4 Casino Suits or Diamond Star in Center */}
      <polygon
        points="50,33 54,45 66,50 54,55 50,67 46,55 34,50 46,45"
        fill="#facc15"
      />
      <circle cx="50" cy="50" r="3" fill="#ffffff" />
    </svg>
  );
}
