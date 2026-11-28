import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  BroadcastContext,
  BroadcastType,
  BroadcastOptions,
  BroadcastPhase,
  BroadcastContextValue
} from './BroadcastContext';
import { BROADCAST_CONFIG } from './config/broadcastConfig';

export function BroadcastProvider({ children }: { children: React.ReactNode }) {
  const [activeBroadcast, setActiveBroadcast] = useState<BroadcastOptions | null>(null);
  const [currentPhase, setCurrentPhase] = useState<BroadcastPhase>('idle');
  const timerRefs = useRef<NodeJS.Timeout[]>([]);

  const clearAllTimers = useCallback(() => {
    timerRefs.current.forEach((t) => clearTimeout(t));
    timerRefs.current = [];
  }, []);

  const hide = useCallback(() => {
    clearAllTimers();
    setCurrentPhase('idle');
    setActiveBroadcast(null);
  }, [clearAllTimers]);

  const show = useCallback((options: BroadcastOptions) => {
    clearAllTimers();

    const duration = options.duration || BROADCAST_CONFIG.defaultDuration;
    const scale = duration / BROADCAST_CONFIG.defaultDuration;
    const entranceTime = Math.round(BROADCAST_CONFIG.entranceDuration * scale);
    const brandingTime = Math.round((BROADCAST_CONFIG.entranceDuration + BROADCAST_CONFIG.brandingDuration) * scale);
    const announcementTime = Math.round((BROADCAST_CONFIG.entranceDuration + BROADCAST_CONFIG.brandingDuration + BROADCAST_CONFIG.announcementDuration) * scale);
    const holdTime = Math.round((BROADCAST_CONFIG.entranceDuration + BROADCAST_CONFIG.brandingDuration + BROADCAST_CONFIG.announcementDuration + BROADCAST_CONFIG.holdDuration) * scale);
    const exitTime = duration;

    setActiveBroadcast({
      ...options,
      duration,
      displayMode: options.displayMode || 'game-viewport',
    });
    setCurrentPhase('entrance');

    // Phase 2: Branding (500ms)
    const t1 = setTimeout(() => {
      setCurrentPhase('branding');
    }, entranceTime);

    // Phase 3: Main announcement (1200ms)
    const t2 = setTimeout(() => {
      setCurrentPhase('announcement');
    }, brandingTime);

    // Phase 4: Hold (2200ms)
    const t3 = setTimeout(() => {
      setCurrentPhase('hold');
    }, announcementTime);

    // Phase 5: Exit (3000ms)
    const t4 = setTimeout(() => {
      setCurrentPhase('exit');
    }, holdTime);

    // Complete & Hide (3600ms)
    const t5 = setTimeout(() => {
      hide();
    }, exitTime);

    timerRefs.current = [t1, t2, t3, t4, t5];
  }, [clearAllTimers, hide]);

  const play = useCallback((type: BroadcastType, options?: Partial<BroadcastOptions>) => {
    show({
      type,
      ...options,
    });
  }, [show]);

  // Clean up on unmount
  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const value: BroadcastContextValue = {
    activeBroadcast,
    isPlaying: activeBroadcast !== null,
    currentPhase,
    play,
    show,
    hide,
  };

  // Expose on window for runtime testing & inspection
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).__broadcast = value;
    }
  }, [value]);

  return (
    <BroadcastContext.Provider value={value}>
      {children}
    </BroadcastContext.Provider>
  );
}
