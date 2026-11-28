import React from 'react';

interface BroadcastControllerProps {
  gameId?: string;
  enabled?: boolean;
}

export function BroadcastController({ gameId = 'roulette', enabled = true }: BroadcastControllerProps) {
  // All broadcast transitions are synchronized authoritatively in LiveDealerStage alongside video playback
  return null;
}
