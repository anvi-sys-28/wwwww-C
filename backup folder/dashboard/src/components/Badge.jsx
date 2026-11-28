import React from 'react';

export function Badge({ children, variant = 'default', className = '' }) {
  const variants = {
    live: 'bg-rose-500/15 text-rose-400 border border-rose-500/30 animate-pulse',
    success: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
    warning: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
    info: 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30',
    default: 'bg-slate-800 text-slate-300 border border-slate-700'
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider ${variants[variant] || variants.default} ${className}`}>
      {children}
    </span>
  );
}
