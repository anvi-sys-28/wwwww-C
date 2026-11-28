'use client';

import React from 'react';
import { Flame, Snowflake } from 'lucide-react';
import { useRouletteStore } from '@/lib/roulette/useRouletteStore';
import { getNumberColor } from '@/lib/roulette/rouletteEngine';

interface StatsDonutWidgetProps {
  luckyMultipliers?: Record<number, number>;
}

export function StatsDonutWidget({ luckyMultipliers = {} }: StatsDonutWidgetProps) {
  const recentNumbers = useRouletteStore((s) => s.recentNumbers);
  const liveRoundId = useRouletteStore((s) => s.liveRoundId);

  // Compute Hot & Cold Numbers based on recent spins
  const frequency: Record<number, number> = {};
  for (let i = 0; i <= 36; i++) frequency[i] = 0;
  recentNumbers.forEach((n) => {
    frequency[n] = (frequency[n] || 0) + 1;
  });

  const sortedNumbers = Object.keys(frequency)
    .map(Number)
    .sort((a, b) => frequency[b] - frequency[a]);

  // Fallback realistic Hot/Cold numbers matching screenshot if history is short
  const hotNumbers =
    recentNumbers.length >= 5
      ? sortedNumbers.slice(0, 5)
      : [34, 27, 16, 7, 2];

  const coldNumbers =
    recentNumbers.length >= 5
      ? sortedNumbers.slice(-5).reverse()
      : [25, 11, 30, 22, 28];

  const recentList = recentNumbers.slice(0, 7);

  return (
    <div className="flex flex-col items-end gap-1.5 select-none pointer-events-auto">
      {/* Mini Roulette Wheel Diagram & Donut STATS Widget */}
      <div className="flex items-center gap-2 bg-black/75 backdrop-blur-md rounded-2xl border border-white/20 p-2 shadow-2xl">
        {/* Stylized Mini Circular Roulette Wheel Graphics */}
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full border-2 border-[#D4AF37]/50 p-1 flex items-center justify-center bg-radial from-[#151a24] to-[#090b10] shadow-inner overflow-hidden">
          {/* Wheel radial rays */}
          <div className="absolute inset-0 rounded-full opacity-35 bg-[conic-gradient(from_0deg,_#dc2626_0deg_9.7deg,_#111827_9.7deg_19.4deg,_#15803d_19.4deg_29deg,_#dc2626_29deg_38.7deg,_#111827_38.7deg_48.4deg,_#dc2626_48.4deg_58deg,_#111827_58deg_68deg,_#dc2626_68deg_78deg,_#111827_78deg_88deg,_#dc2626_88deg_98deg,_#111827_98deg_108deg,_#dc2626_108deg_118deg,_#111827_118deg_128deg,_#dc2626_128deg_138deg,_#111827_138deg_148deg,_#dc2626_148deg_158deg,_#111827_158deg_168deg,_#dc2626_168deg_178deg,_#111827_178deg_188deg,_#dc2626_188deg_198deg,_#111827_198deg_208deg,_#dc2626_208deg_218deg,_#111827_218deg_228deg,_#dc2626_228deg_238deg,_#111827_238deg_248deg,_#dc2626_248deg_258deg,_#111827_258deg_268deg,_#dc2626_268deg_278deg,_#111827_278deg_288deg,_#dc2626_288deg_298deg,_#111827_298deg_308deg,_#dc2626_308deg_318deg,_#111827_318deg_328deg,_#dc2626_328deg_338deg,_#111827_338deg_348deg,_#dc2626_348deg_360deg)] pointer-events-none" />
          <div className="relative w-8 h-8 rounded-full bg-black/90 border border-[#D4AF37]/60 flex items-center justify-center shadow-lg">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping opacity-75" />
            <div className="w-2 h-2 rounded-full bg-white absolute" />
          </div>
        </div>

        {/* Hot / Donut Stats / Cold Box */}
        <div className="flex items-center gap-2 bg-black/85 px-3 py-1.5 rounded-xl border border-white/10">
          {/* Hot Numbers Column (Red Flame) */}
          <div className="flex flex-col items-center">
            <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500 mb-0.5" />
            <div className="flex flex-col gap-0.5">
              {hotNumbers.map((num) => (
                <span
                  key={`hot-${num}`}
                  className="text-[9.5px] font-black text-red-400 font-mono"
                >
                  {num}
                </span>
              ))}
            </div>
          </div>

          {/* Donut STATS Ring */}
          <div className="relative w-12 h-12 flex items-center justify-center">
            {/* Donut SVG Ring */}
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-neutral-800"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-red-500"
                strokeDasharray="48, 100"
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-cyan-400"
                strokeDasharray="48, 100"
                strokeDashoffset="-52"
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[7.5px] font-black tracking-widest text-neutral-200">
                STATS
              </span>
            </div>
          </div>

          {/* Cold Numbers Column (Cyan Snowflake) */}
          <div className="flex flex-col items-center">
            <Snowflake className="w-3.5 h-3.5 text-cyan-400 mb-0.5" />
            <div className="flex flex-col gap-0.5">
              {coldNumbers.map((num) => (
                <span
                  key={`cold-${num}`}
                  className="text-[9.5px] font-black text-cyan-400 font-mono"
                >
                  {num}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Numbers History Horizontal Ribbon */}
      <div className="flex items-center gap-1 bg-black/80 backdrop-blur-md px-2 py-1 rounded-xl border border-white/15 shadow-xl">
        {recentList.map((num, idx) => {
          const color = getNumberColor(num);
          const mult = luckyMultipliers[num] || (idx === 2 ? 75 : idx === 4 ? 400 : null);

          let bgClass = 'bg-[#991b1b] border-red-500/40 text-white';
          if (color === 'black') bgClass = 'bg-[#1e293b] border-slate-600 text-white';
          if (color === 'green') bgClass = 'bg-[#15803d] border-emerald-500 text-white';

          return (
            <div
              key={`recent-ribbon-${num}-${idx}`}
              className={`relative flex flex-col items-center justify-center px-1.5 py-0.5 min-w-[22px] rounded border shadow-sm ${bgClass}`}
            >
              <span className="text-[10px] font-black leading-tight">{num}</span>
              {mult && (
                <span className="text-[7px] font-black text-amber-300 -mt-0.5 leading-none">
                  {mult}x
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Table Information & Round Stamp */}
      <div className="flex flex-col items-end text-[10px] text-neutral-400 drop-shadow pr-1">
        <span className="font-semibold text-neutral-300">
          Royal Roulette <strong className="text-white">₹ 20 - 10,000,000</strong>
        </span>
        <span className="text-[9px] font-mono text-neutral-500">
          {new Date().toLocaleTimeString()} #{liveRoundId || '09693110'}
        </span>
      </div>
    </div>
  );
}
