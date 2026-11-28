import React, { createContext, useContext } from 'react';

export type BroadcastType =
  | 'bets-open'
  | 'bets-closed'
  | 'replay'
  | 'winner'
  | 'round-complete'
  | 'next-round';
export type DisplayMode = 'game-viewport' | 'fullscreen';
export type BroadcastPhase = 'idle' | 'entrance' | 'branding' | 'announcement' | 'hold' | 'exit';

export interface BroadcastOptions {
  type: BroadcastType;
  duration?: number;
  displayMode?: DisplayMode;
  payload?: any;
}

export interface BroadcastContextValue {
  activeBroadcast: BroadcastOptions | null;
  isPlaying: boolean;
  currentPhase: BroadcastPhase;
  play: (type: BroadcastType, options?: Partial<BroadcastOptions>) => void;
  show: (options: BroadcastOptions) => void;
  hide: () => void;
}

export const BroadcastContext = createContext<BroadcastContextValue | null>(null);

export function useBroadcast(): BroadcastContextValue {
  const context = useContext(BroadcastContext);
  if (!context) {
    throw new Error('useBroadcast must be used within a BroadcastProvider');
  }
  return context;
}
