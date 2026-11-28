import React from 'react';
import { EUROPEAN_NUMBERS, getNumberColor } from '@/lib/roulette/rouletteEngine';

interface RouletteArcRevealBadgeProps {
  winningNumber: number | null;
  show: boolean;
  className?: string;
}

function describeArcSector(
  cx: number,
  cy: number,
  rIn: number,
  rOut: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const a1 = (startAngleDeg * Math.PI) / 180;
  const a2 = (endAngleDeg * Math.PI) / 180;

  const x1 = cx + rOut * Math.cos(a1);
  const y1 = cy + rOut * Math.sin(a1);
  const x2 = cx + rOut * Math.cos(a2);
  const y2 = cy + rOut * Math.sin(a2);

  const x3 = cx + rIn * Math.cos(a2);
  const y3 = cy + rIn * Math.sin(a2);
  const x4 = cx + rIn * Math.cos(a1);
  const y4 = cy + rIn * Math.sin(a1);

  const largeArc = endAngleDeg - startAngleDeg > 180 ? 1 : 0;

  return `M ${x1} ${y1} A ${rOut} ${rOut} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${rIn} ${rIn} 0 ${largeArc} 0 ${x4} ${y4} Z`;
}

function getTextPos(
  cx: number,
  cy: number,
  rIn: number,
  rOut: number,
  startAngleDeg: number,
  endAngleDeg: number
): { x: number; y: number } {
  const mid = (((startAngleDeg + endAngleDeg) / 2) * Math.PI) / 180;
  const r = (rIn + rOut) / 2;
  return {
    x: cx + r * Math.cos(mid),
    y: cy + r * Math.sin(mid),
  };
}

export function getRouletteNeighbors(winningNumber: number) {
  const idx = EUROPEAN_NUMBERS.indexOf(winningNumber);
  if (idx === -1) return { left: 9, center: winningNumber, right: 18 };
  const leftIdx = (idx - 1 + EUROPEAN_NUMBERS.length) % EUROPEAN_NUMBERS.length;
  const rightIdx = (idx + 1) % EUROPEAN_NUMBERS.length;
  return {
    left: EUROPEAN_NUMBERS[leftIdx],
    center: winningNumber,
    right: EUROPEAN_NUMBERS[rightIdx],
  };
}

export function RouletteArcRevealBadge({
  winningNumber,
  show,
  className = '',
}: RouletteArcRevealBadgeProps) {
  if (winningNumber === null || winningNumber === undefined) return null;

  const neighbors = getRouletteNeighbors(winningNumber);

  const cx = 200;
  const cy = 190;
  const rIn = 70;
  const rOut = 140;

  // Exact arc angles from reference image:
  // Left: -155° to -114°
  // Center: -112° to -68° (elevated by 14px outer radius)
  // Right: -66° to -25°
  const leftPath = describeArcSector(cx, cy, rIn, rOut, -155, -114);
  const leftText = getTextPos(cx, cy, rIn, rOut, -155, -114);

  const centerPath = describeArcSector(cx, cy, rIn, rOut + 14, -112, -68);
  const centerText = getTextPos(cx, cy, rIn, rOut + 14, -112, -68);

  const rightPath = describeArcSector(cx, cy, rIn, rOut, -66, -25);
  const rightText = getTextPos(cx, cy, rIn, rOut, -66, -25);

  const getGradId = (num: number) => {
    const c = getNumberColor(num);
    if (c === 'red') return 'url(#arcRedGrad)';
    if (c === 'black') return 'url(#arcBlackGrad)';
    return 'url(#arcGreenGrad)';
  };

  return (
    <div
      className={`pointer-events-none select-none transition-all duration-700 ease-out transform ${
        show
          ? 'opacity-100 scale-100 translate-y-0 drop-shadow-[0_15px_30px_rgba(0,0,0,0.9)]'
          : 'opacity-0 scale-90 translate-y-4 pointer-events-none'
      } ${className}`}
    >
      <svg
        width="360"
        height="220"
        viewBox="0 0 400 240"
        className="w-[280px] sm:w-[320px] md:w-[360px] h-auto overflow-visible"
        style={{ filter: 'drop-shadow(0 12px 25px rgba(0,0,0,0.85))' }}
      >
        <defs>
          {/* Authentic red gradient */}
          <linearGradient id="arcRedGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>

          {/* Authentic black gradient */}
          <linearGradient id="arcBlackGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1c1917" />
            <stop offset="100%" stopColor="#080808" />
          </linearGradient>

          {/* Authentic zero green gradient */}
          <linearGradient id="arcGreenGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#16a34a" />
            <stop offset="100%" stopColor="#064e3b" />
          </linearGradient>

          {/* Glowing Golden Border for winning pocket */}
          <linearGradient id="arcGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>

          {/* Outer glow filter for gold elevation */}
          <filter id="goldGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#f59e0b" floodOpacity="0.45" />
          </filter>
        </defs>

        {/* Left Neighbor Sector */}
        <path
          d={leftPath}
          fill={getGradId(neighbors.left)}
          stroke="#000000"
          strokeWidth="1.5"
          className="transition-colors duration-300"
        />
        <text
          x={leftText.x}
          y={leftText.y}
          fill="#ffffff"
          fontSize="28"
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
          textAnchor="middle"
          dominantBaseline="central"
        >
          {neighbors.left}
        </text>

        {/* Right Neighbor Sector */}
        <path
          d={rightPath}
          fill={getGradId(neighbors.right)}
          stroke="#000000"
          strokeWidth="1.5"
          className="transition-colors duration-300"
        />
        <text
          x={rightText.x}
          y={rightText.y}
          fill="#ffffff"
          fontSize="28"
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
          textAnchor="middle"
          dominantBaseline="central"
        >
          {neighbors.right}
        </text>

        {/* Center Sector - Elevated Winning Number with Gold Rim */}
        <path
          d={centerPath}
          fill={getGradId(neighbors.center)}
          stroke="url(#arcGoldGrad)"
          strokeWidth="2.8"
          filter="url(#goldGlow)"
          className="transition-all duration-300"
        />
        <text
          x={centerText.x}
          y={centerText.y}
          fill="#ffffff"
          fontSize="44"
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
          letterSpacing="-1px"
          textAnchor="middle"
          dominantBaseline="central"
        >
          {neighbors.center}
        </text>
      </svg>
    </div>
  );
}
