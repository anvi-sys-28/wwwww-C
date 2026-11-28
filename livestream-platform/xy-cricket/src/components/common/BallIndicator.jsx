import React from 'react';

export function BallIndicator({ event, size = 'md' }) {
  const val = String(event || '0').trim().toUpperCase();

  const sizeClasses = {
    sm: 'w-6 h-6 text-[10px]',
    md: 'w-7 h-7 text-xs',
    lg: 'w-8 h-8 text-sm'
  };

  let bgClass = 'bg-slate-100 text-slate-700 border-slate-300';

  if (val === '4') {
    bgClass = 'bg-amber-500 text-white font-bold border-amber-600 shadow-sm shadow-amber-500/30';
  } else if (val === '6') {
    bgClass = 'bg-emerald-600 text-white font-bold border-emerald-700 shadow-sm shadow-emerald-600/30';
  } else if (val === 'W' || val === 'OUT') {
    bgClass = 'bg-rose-600 text-white font-black border-rose-700 shadow-sm shadow-rose-600/30 animate-pulse';
  } else if (val === '1' || val === '2' || val === '3') {
    bgClass = 'bg-sky-50 text-sky-800 font-semibold border-sky-300';
  } else if (val === 'WD' || val === 'NB') {
    bgClass = 'bg-purple-600 text-white font-bold border-purple-700';
  } else if (val === '0' || val === '•') {
    bgClass = 'bg-slate-100 text-slate-500 border-slate-200';
  }

  return (
    <div
      className={`rounded-full flex items-center justify-center border font-mono select-none transition-transform hover:scale-110 ${sizeClasses[size] || sizeClasses.md} ${bgClass}`}
      title={`Ball outcome: ${val}`}
    >
      {val === '0' ? '•' : val}
    </div>
  );
}

export default BallIndicator;
