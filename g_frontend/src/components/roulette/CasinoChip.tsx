'use client';

import React from 'react';

export type ChipDenomination = 20 | 100 | 500 | 2000 | 10000 | 50000 | 100000;

export interface ChipTheme {
  value: ChipDenomination;
  label: string;
  primaryColor: string; // Outer rim primary
  secondaryColor: string; // Outer rim contrast notch
  innerBg: string; // Inner core background
  accentColor: string; // Inner ring accent
  textColor: string;
}

export const CHIP_THEMES: Record<ChipDenomination, ChipTheme> = {
  20: {
    value: 20,
    label: '20',
    primaryColor: '#0e7490', // Deep Cyan / Teal
    secondaryColor: '#f43f5e', // Coral Red notch accents
    innerBg: '#082f49',
    accentColor: '#38bdf8',
    textColor: '#ffffff',
  },
  100: {
    value: 100,
    label: '100',
    primaryColor: '#991b1b', // Burgundy Red
    secondaryColor: '#f1f5f9', // White notch accents
    innerBg: '#450a0a',
    accentColor: '#ef4444',
    textColor: '#ffffff',
  },
  500: {
    value: 500,
    label: '500',
    primaryColor: '#6b21a8', // Royal Purple
    secondaryColor: '#f59e0b', // Gold notch accents
    innerBg: '#3b0764',
    accentColor: '#a855f7',
    textColor: '#ffffff',
  },
  2000: {
    value: 2000,
    label: '2000',
    primaryColor: '#4338ca', // Indigo / Deep Blue
    secondaryColor: '#ec4899', // Pink notch accents
    innerBg: '#1e1b4b',
    accentColor: '#818cf8',
    textColor: '#ffffff',
  },
  10000: {
    value: 10000,
    label: '10K',
    primaryColor: '#047857', // Emerald / Jade Green
    secondaryColor: '#f59e0b', // Gold notch accents
    innerBg: '#064e3b',
    accentColor: '#34d399',
    textColor: '#ffffff',
  },
  50000: {
    value: 50000,
    label: '50K',
    primaryColor: '#b45309', // Amber / Gold
    secondaryColor: '#8b5cf6', // Purple notch accents
    innerBg: '#451a03',
    accentColor: '#fbbf24',
    textColor: '#ffffff',
  },
  100000: {
    value: 100000,
    label: '100K',
    primaryColor: '#334155', // Charcoal / Silver Platinum
    secondaryColor: '#f8fafc', // White notch accents
    innerBg: '#0f172a',
    accentColor: '#94a3b8',
    textColor: '#ffffff',
  },
};

interface CasinoChipProps {
  denomination: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  count?: number;
  className?: string;
  onClick?: () => void;
}

export function CasinoChip({
  denomination,
  size = 'md',
  selected = false,
  count,
  className = '',
  onClick,
}: CasinoChipProps) {
  // Find nearest chip theme
  const val = (CHIP_THEMES[denomination as ChipDenomination] ? denomination : 20) as ChipDenomination;
  const theme = CHIP_THEMES[val];

  let dim = 44;
  let fontSize = 11;
  if (size === 'xs') {
    dim = 20;
    fontSize = 7;
  } else if (size === 'sm') {
    dim = 26;
    fontSize = 8;
  } else if (size === 'lg') {
    dim = 50;
    fontSize = 12;
  }

  // 6 Notch angles for realistic casino chip edge inserts
  const notches = [0, 60, 120, 180, 240, 300];

  return (
    <div
      onClick={onClick}
      style={{ width: dim, height: dim }}
      className={`relative inline-flex items-center justify-center select-none cursor-pointer rounded-full transition-transform duration-200 transform-gpu ${
        selected
          ? 'scale-110 z-10 drop-shadow-[0_0_12px_rgba(255,255,255,0.9)]'
          : 'hover:scale-105 active:scale-95'
      } ${className}`}
    >
      {/* Outer Selection Glow Ring matching screenshot */}
      {selected && (
        <div className="absolute -inset-1 rounded-full border-2 border-white ring-2 ring-cyan-400/60 animate-pulse pointer-events-none" />
      )}

      {/* SVG Vector Casino Chip */}
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full drop-shadow-md overflow-visible"
        aria-hidden="true"
      >
        <defs>
          {/* Subtle 3D Top-Down Radial Lighting */}
          <radialGradient id={`chip-light-${val}`} cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="60%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.55" />
          </radialGradient>

          {/* Inner Disc Gradient */}
          <radialGradient id={`chip-inner-${val}`} cx="50%" cy="40%" r="50%">
            <stop offset="0%" stopColor={theme.accentColor} stopOpacity="0.3" />
            <stop offset="100%" stopColor={theme.innerBg} stopOpacity="0.95" />
          </radialGradient>
        </defs>

        {/* Outer Shadow Ring */}
        <circle cx="50" cy="50" r="48" fill="#000000" opacity="0.35" />

        {/* Primary Outer Rim Base */}
        <circle cx="50" cy="50" r="46" fill={theme.primaryColor} />

        {/* 6 Contrasting Edge Stripes (Notches) */}
        {notches.map((angle) => (
          <g key={angle} transform={`rotate(${angle} 50 50)`}>
            <rect
              x="44"
              y="4"
              width="12"
              height="11"
              rx="1.5"
              fill={theme.secondaryColor}
              stroke="#000000"
              strokeWidth="0.75"
              opacity="0.9"
            />
          </g>
        ))}

        {/* Inner Concentric Rim Border */}
        <circle
          cx="50"
          cy="50"
          r="34"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.5"
          opacity="0.8"
        />

        {/* Fine Dashed Stitch Ring */}
        <circle
          cx="50"
          cy="50"
          r="31"
          fill="none"
          stroke={theme.accentColor}
          strokeWidth="1"
          strokeDasharray="2.5 2.5"
          opacity="0.8"
        />

        {/* Center Recessed Denomination Disc */}
        <circle
          cx="50"
          cy="50"
          r="26"
          fill={`url(#chip-inner-${val})`}
          stroke="#ffffff"
          strokeWidth="1"
          strokeOpacity="0.4"
        />

        {/* Denomination Text */}
        <text
          x="50"
          y="54"
          textAnchor="middle"
          dominantBaseline="middle"
          fill={theme.textColor}
          fontSize={theme.label.length >= 4 ? 20 : 25}
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
          letterSpacing="-0.5"
          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
        >
          {theme.label}
        </text>

        {/* 3D Specular Highlight Arc (Top Gloss) */}
        <path
          d="M 20 40 A 34 34 0 0 1 80 40 A 34 26 0 0 0 20 40 Z"
          fill="#ffffff"
          opacity="0.22"
          pointerEvents="none"
        />

        {/* 3D Radial Overlay */}
        <circle
          cx="50"
          cy="50"
          r="46"
          fill={`url(#chip-light-${val})`}
          pointerEvents="none"
        />
      </svg>

      {/* Stack Counter Badge (if multiple chips stacked on table) */}
      {count !== undefined && count > 1 && (
        <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-1 bg-black/90 text-amber-300 border border-amber-400 text-[8px] font-black rounded-full flex items-center justify-center shadow-md">
          {count}
        </span>
      )}
    </div>
  );
}
