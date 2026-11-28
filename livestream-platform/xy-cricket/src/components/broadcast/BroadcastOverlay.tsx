import React from 'react';
import { useBroadcast } from './BroadcastContext';
import { BetsOpenAnimation } from './animations/BetsOpenAnimation';
import { BetsClosedAnimation } from './animations/BetsClosedAnimation';
import { WinnerAnimation } from './animations/WinnerAnimation';
import { RoundCompleteAnimation } from './animations/RoundCompleteAnimation';
import { NextRoundAnimation } from './animations/NextRoundAnimation';
import { ReplayAnimation } from './animations/ReplayAnimation';

interface BroadcastOverlayProps {
  forcedDisplayMode?: 'game-viewport' | 'fullscreen';
}

export function BroadcastOverlay({ forcedDisplayMode }: BroadcastOverlayProps) {
  const { isPlaying, activeBroadcast } = useBroadcast();

  if (!isPlaying || !activeBroadcast) return null;

  const displayMode = forcedDisplayMode || activeBroadcast.displayMode || 'game-viewport';

  const containerClasses =
    displayMode === 'fullscreen'
      ? 'fixed inset-0 z-50 overflow-hidden pointer-events-none'
      : 'absolute inset-0 z-[45] overflow-hidden pointer-events-none';

  return (
    <div className={containerClasses} aria-live="polite">
      {activeBroadcast.type === 'round-complete' && <RoundCompleteAnimation />}
      {activeBroadcast.type === 'next-round' && <NextRoundAnimation />}
      {activeBroadcast.type === 'bets-open' && <BetsOpenAnimation />}
      {activeBroadcast.type === 'bets-closed' && <BetsClosedAnimation />}
      {activeBroadcast.type === 'winner' && <WinnerAnimation />}
      {activeBroadcast.type === 'replay' && <ReplayAnimation />}
    </div>
  );
}
