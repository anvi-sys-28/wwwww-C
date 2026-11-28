'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { LiveDealerStage } from '@/components/roulette/LiveDealerStage';
import { RoyalRouletteHeader } from '@/components/roulette/RoyalRouletteHeader';
import { RouletteLiveCountdown } from '@/components/roulette/RouletteLiveCountdown';
import { RouletteRacetrack } from '@/components/roulette/RouletteRacetrack';
import { RoyalBettingBoard } from '@/components/roulette/RoyalBettingBoard';
import { StatsDonutWidget } from '@/components/roulette/StatsDonutWidget';
import { WinningBadge } from '@/components/roulette/WinningBadge';
import { useRouletteStore } from '@/lib/roulette/useRouletteStore';
import { useGameStore } from '@/lib/shared/useGameStore';

const StatsSheet = dynamic(
  () => import('@/components/roulette/StatsSheet').then((mod) => mod.StatsSheet),
  { ssr: false }
);

const SettingsModal = dynamic(
  () => import('@/components/roulette/SettingsModal').then((mod) => mod.SettingsModal),
  { ssr: false }
);

const AccountModal = dynamic(
  () => import('@/components/shared/AccountModal').then((mod) => mod.AccountModal),
  { ssr: false }
);

const RequestCoinsModal = dynamic(
  () => import('@/components/shared/RequestCoinsModal').then((mod) => mod.RequestCoinsModal),
  { ssr: false }
);

export default function RoulettePage() {
  const syncLiveTick = useRouletteStore((s) => s.syncLiveTick);
  const livePhase = useRouletteStore((s) => s.livePhase);

  // Interface State
  const [viewMode, setViewMode] = useState<'video' | '3d'>('video');

  // Synchronous Live Roulette Loop (100ms tick for sub-second precision countdown & phase syncing)
  useEffect(() => {
    syncLiveTick();
    const interval = setInterval(() => {
      syncLiveTick();
    }, 100);
    return () => clearInterval(interval);
  }, [syncLiveTick]);

  // Sync authentic casino coins and online presence heartbeat
  useEffect(() => {
    try {
      const userCoins = localStorage.getItem('playin_user_coins');
      if (userCoins && !isNaN(Number(userCoins))) {
        const amt = Number(userCoins);
        useRouletteStore.getState().resetBalance(amt);
        useGameStore.getState().resetBalance(amt);
      }

      fetch('/api/casino/auth')
        .then((res) => res.json())
        .then((data) => {
          if (data?.user?.coins !== undefined && data.user.coins !== null) {
            useRouletteStore.getState().resetBalance(data.user.coins);
            useGameStore.getState().resetBalance(data.user.coins);
            try {
              localStorage.setItem('playin_user_coins', String(data.user.coins));
            } catch {}
          }
        })
        .catch(() => {});

      // Online presence heartbeat
      const pingPresence = () => {
        fetch('/api/casino/presence', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ game: 'ROULETTE' }),
        })
          .then((res) => res.json())
          .then((data) => {
            if (data?.roulette?.count !== undefined) {
              useRouletteStore.setState({ activePlayersCount: data.roulette.count });
            }
            if (data?.userCoins !== undefined && data.userCoins !== null) {
              const currentPhase = useRouletteStore.getState().livePhase;
              const currentBets = useRouletteStore.getState().bets;
              if (currentPhase === 'betting' && Object.keys(currentBets).length === 0) {
                const curBal = useRouletteStore.getState().balance;
                if (curBal !== data.userCoins) {
                  useRouletteStore.getState().resetBalance(data.userCoins);
                  useGameStore.getState().resetBalance(data.userCoins);
                  try {
                    localStorage.setItem('playin_user_coins', String(data.userCoins));
                    localStorage.setItem('playin_coins', String(data.userCoins));
                  } catch {}
                }
              }
            }
          })
          .catch(() => {});
      };

      pingPresence();
      const pInterval = setInterval(pingPresence, 5000);
      return () => clearInterval(pInterval);
    } catch {}

    if (typeof window !== 'undefined') {
      (window as any).__useRouletteStore = useRouletteStore;
    }
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black select-none text-white flex flex-col justify-between font-sans">
      {/* 1. Fullscreen Live Dealer Stage & 3D Wheel */}
      <LiveDealerStage viewMode={viewMode} />

      {/* 2. Top Navigation Bar matching reference image */}
      <RoyalRouletteHeader
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode((prev) => (prev === 'video' ? '3d' : 'video'))}
      />

      {/* 3. Center Section: 15-Second Live Casino Countdown */}
      <div className="relative z-20 flex justify-center pointer-events-none mt-auto mb-1 sm:mb-2">
        <RouletteLiveCountdown />
      </div>

      {/* 4. Lower Third Stage: Racetrack (Left) + Betting Board & Chips (Center) + Stats (Right) */}
      <div className="relative z-20 w-full px-2 sm:px-4 md:px-6 pb-1.5 sm:pb-3 flex items-end justify-center md:justify-between gap-2 sm:gap-4 pointer-events-none mt-auto">
        {/* Left: European Racetrack Betting Oval & Balance (Desktop / Tablet) */}
        <div className="hidden md:flex items-end shrink-0">
          <RouletteRacetrack />
        </div>

        {/* Center: Sleek Glass Betting Board Felt & Physical Casino Chips */}
        <div className="flex-1 max-w-[620px] flex justify-center pointer-events-auto">
          <RoyalBettingBoard />
        </div>

        {/* Right: Wheel Graphic, STATS Donut & Recent Results Ribbon (Desktop / Tablet) */}
        <div className="hidden md:flex items-end shrink-0">
          <StatsDonutWidget />
        </div>
      </div>

      {/* 4. Overlays, Modals & Celebration Effects */}
      <WinningBadge />
      <StatsSheet />
      <SettingsModal />
      <AccountModal />
      <RequestCoinsModal />
    </div>
  );
}
