import React from 'react';

/**
 * Realistic 3D Golden Casino Coin SVG with embossed currency symbol and golden gleam
 */
export default function GoldCoinSvg({
  symbol = '₹',
  size = 48,
  className = '',
  style = {}
}) {
  const id = Math.random().toString(36).substring(2, 7);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`drop-shadow-[0_12px_20px_rgba(234,179,8,0.45)] ${className}`}
      style={style}
    >
      <defs>
        {/* Gold Outer Bevel */}
        <radialGradient id={`coin-rim-${id}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="25%" stopColor="#fde047" />
          <stop offset="60%" stopColor="#eab308" />
          <stop offset="85%" stopColor="#ca8a04" />
          <stop offset="100%" stopColor="#713f12" />
        </radialGradient>

        {/* Inner Coin Face */}
        <radialGradient id={`coin-face-${id}`} cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="90%" stopColor="#a16207" />
          <stop offset="100%" stopColor="#713f12" />
        </radialGradient>

        {/* Specular Glint */}
        <linearGradient id={`coin-glint-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* 3D Depth Rim (Drop Shadow Base) */}
      <circle cx="50" cy="52" r="46" fill="#713f12" opacity="0.8" />

      {/* Outer Coin Rim */}
      <circle cx="50" cy="50" r="46" fill={`url(#coin-rim-${id})`} stroke="#854d0e" strokeWidth="2" />

      {/* Beaded Edge Ring */}
      <circle
        cx="50"
        cy="50"
        r="40"
        fill="none"
        stroke="#854d0e"
        strokeWidth="2.5"
        strokeDasharray="3 4"
      />

      {/* Inner Recessed Face */}
      <circle cx="50" cy="50" r="36" fill={`url(#coin-face-${id})`} stroke="#fef08a" strokeWidth="1" />

      {/* Embossed Symbol (₹ or $) */}
      <text
        x="50"
        y="59"
        textAnchor="middle"
        fontSize="34"
        fontWeight="900"
        fontFamily="sans-serif"
        fill="#854d0e"
        opacity="0.6"
      >
        {symbol}
      </text>
      <text
        x="49"
        y="58"
        textAnchor="middle"
        fontSize="34"
        fontWeight="900"
        fontFamily="sans-serif"
        fill="#fffbeb"
      >
        {symbol}
      </text>

      {/* Specular Curved Highlight */}
      <path
        d="M 22 36 A 34 34 0 0 1 78 36 A 34 26 0 0 0 22 36 Z"
        fill={`url(#coin-glint-${id})`}
        opacity="0.6"
      />

      {/* Star Sparkle Glint on Top Right */}
      <polygon
        points="75,22 77,26 81,27 77,28 75,32 74,28 70,27 74,26"
        fill="#ffffff"
      />
    </svg>
  );
}
