'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';

interface MultiplierToggleProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
}

export function MultiplierToggle({ enabled, onToggle }: MultiplierToggleProps) {
  return (
    <div className="flex items-center gap-1.5 p-1 rounded-full bg-black/85 backdrop-blur-md border border-white/20 shadow-xl select-none">
      <span className="text-[10px] font-black uppercase tracking-wider text-neutral-300 pl-2 pr-1">
        MULTIPLIERS
      </span>

      <div className="flex items-center gap-0.5 bg-neutral-900/90 rounded-full p-0.5 border border-white/10">
        <button
          type="button"
          onClick={() => onToggle(false)}
          className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase transition-all ${
            !enabled
              ? 'bg-neutral-700 text-white shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          OFF
        </button>

        <button
          type="button"
          onClick={() => onToggle(true)}
          className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase transition-all ${
            enabled
              ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-black shadow-[0_0_12px_rgba(245,158,11,0.6)] animate-pulse'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Sparkles className="w-2.5 h-2.5 text-black fill-black" />
          <span>ON</span>
        </button>
      </div>
    </div>
  );
}
