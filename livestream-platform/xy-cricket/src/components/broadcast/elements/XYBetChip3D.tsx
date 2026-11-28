import React from 'react';

interface XYBetChip3DProps {
  size?: number;
  tiltAngle?: number;
  rotateZ?: number;
  blur?: number;
  opacity?: number;
  className?: string;
}

export function XYBetChip3D({
  size = 110,
  tiltAngle = 30,
  rotateZ = 0,
  blur = 0,
  opacity = 1,
  className = '',
}: XYBetChip3DProps) {
  const idPrefix = React.useId().replace(/:/g, '');

  return (
    <div
      className={`relative select-none pointer-events-none transition-transform ${className}`}
      style={{
        width: size,
        height: size * 0.85, // 3D foreshortened isometric perspective
        transform: `rotate(${rotateZ}deg)`,
        filter: blur > 0 ? `blur(${blur}px)` : 'none',
        opacity,
      }}
    >
      <svg
        viewBox="0 0 200 160"
        className="w-full h-full drop-shadow-[0_15px_25px_rgba(0,0,0,0.85)] filter"
      >
        <defs>
          {/* Golden metallic gradient for outer rim notches */}
          <linearGradient id={`${idPrefix}-goldRim`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF2A3" />
            <stop offset="25%" stopColor="#FFD600" />
            <stop offset="50%" stopColor="#F5B800" />
            <stop offset="75%" stopColor="#D49A00" />
            <stop offset="100%" stopColor="#8A6000" />
          </linearGradient>

          {/* Dark chip body gradient */}
          <radialGradient id={`${idPrefix}-chipBody`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#252525" />
            <stop offset="65%" stopColor="#151515" />
            <stop offset="100%" stopColor="#0B0B0B" />
          </radialGradient>

          {/* Beveled edge gradient */}
          <linearGradient id={`${idPrefix}-edgeBevel`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFE066" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#B38600" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#332400" stopOpacity="0.8" />
          </linearGradient>

          {/* Golden glow filter */}
          <filter id={`${idPrefix}-goldGlow`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Soft Golden Outer Halo Glow */}
        <ellipse
          cx="100"
          cy="80"
          rx="98"
          ry="68"
          fill="none"
          stroke="#FFD600"
          strokeWidth="6"
          filter={`url(#${idPrefix}-goldGlow)`}
          opacity="0.45"
        />

        {/* 3D Chip Thickness / Cylinder Bottom Layer */}
        <ellipse
          cx="100"
          cy="88"
          rx="94"
          ry="64"
          fill="#0a0a0a"
          stroke="url(#${idPrefix}-goldRim)"
          strokeWidth="3"
        />

        {/* Main Chip Face Ellipse (Tilted 3D Isometric Plane) */}
        <ellipse
          cx="100"
          cy="80"
          rx="94"
          ry="64"
          fill={`url(#${idPrefix}-chipBody)`}
          stroke={`url(#${idPrefix}-edgeBevel)`}
          strokeWidth="3.5"
        />

        {/* Outer Alternating Black & Golden Rim Segment Notches (Casino standard 8 spots) */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, idx) => {
          const rad = (angle * Math.PI) / 180;
          const cos = Math.cos(rad);
          const sin = Math.sin(rad);
          const x1 = 100 + cos * 78;
          const y1 = 80 + sin * 53;
          const x2 = 100 + cos * 95;
          const y2 = 80 + sin * 65;

          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={`url(#${idPrefix}-goldRim)`}
              strokeWidth="12"
              strokeLinecap="butt"
            />
          );
        })}

        {/* Inner Gold Inlay Ring */}
        <ellipse
          cx="100"
          cy="80"
          rx="72"
          ry="49"
          fill="none"
          stroke={`url(#${idPrefix}-goldRim)`}
          strokeWidth="2.5"
          opacity="0.95"
        />

        {/* Inner Dashed Ring */}
        <ellipse
          cx="100"
          cy="80"
          rx="66"
          ry="45"
          fill="none"
          stroke={`url(#${idPrefix}-goldRim)`}
          strokeWidth="1.2"
          strokeDasharray="4 4"
          opacity="0.8"
        />

        {/* Core Black Center Disc */}
        <ellipse
          cx="100"
          cy="80"
          rx="56"
          ry="38"
          fill="#111111"
          stroke={`url(#${idPrefix}-goldRim)`}
          strokeWidth="1.5"
        />

        {/* Chip Center Brand Logo: XY BET */}
        <g transform="translate(100, 80) scale(0.9, 0.65)">
          {/* XY Text in white metallic */}
          <text
            x="-16"
            y="7"
            fontFamily="sans-serif"
            fontSize="26"
            fontWeight="900"
            fontStyle="italic"
            textAnchor="middle"
            fill="#FFFFFF"
            letterSpacing="-1"
          >
            XY
          </text>

          {/* BET Badge in Gold/Yellow */}
          <rect
            x="0"
            y="-13"
            width="34"
            height="22"
            rx="4"
            fill="#FFD600"
          />
          <text
            x="17"
            y="4"
            fontFamily="sans-serif"
            fontSize="16"
            fontWeight="900"
            fontStyle="italic"
            textAnchor="middle"
            fill="#000000"
          >
            BET
          </text>
        </g>

        {/* Top-Edge Specular Glass Reflection */}
        <path
          d="M30 65 C55 35 145 35 170 65 C140 45 60 45 30 65 Z"
          fill="#FFFFFF"
          opacity="0.18"
        />
      </svg>
    </div>
  );
}
