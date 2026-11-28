import React, { useState, useEffect } from 'react';
import { LiveDealerStage } from '@/components/roulette/LiveDealerStage';
import { RoyalRouletteHeader } from '@/components/roulette/RoyalRouletteHeader';
import { RouletteLiveCountdown } from '@/components/roulette/RouletteLiveCountdown';
import { RouletteRacetrack } from '@/components/roulette/RouletteRacetrack';
import { RoyalBettingBoard } from '@/components/roulette/RoyalBettingBoard';
import { RoyalChipSelector } from '@/components/roulette/RoyalChipSelector';
import { WinningBadge } from '@/components/roulette/WinningBadge';
import { useRouletteStore } from '@/lib/roulette/useRouletteStore';
import { useGameStore } from '@/lib/shared/useGameStore';
import { StatsSheet } from '@/components/roulette/StatsSheet';
import { SettingsModal } from '@/components/roulette/SettingsModal';
import { AccountModal } from '@/components/shared/AccountModal';
import { RequestCoinsModal } from '@/components/shared/RequestCoinsModal';
import { BroadcastOverlay, BroadcastController } from '@/components/broadcast';

interface RouletteGameViewProps {
  onQuit?: () => void;
}

export default function RouletteGameView({ onQuit }: RouletteGameViewProps) {
  const syncLiveTick = useRouletteStore((s) => s.syncLiveTick);
  const livePhase = useRouletteStore((s) => s.livePhase);
  const balance = useRouletteStore((s) => s.balance);
  const bets = useRouletteStore((s) => s.bets);
  const totalBet = Object.values(bets).reduce((acc, b) => acc + b.amount, 0);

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
      const pingPresence = () => {
        const curUser =
          localStorage.getItem('playin_user_name') ||
          localStorage.getItem('playin_user_id') ||
          'admin';
        fetch('/api/casino/presence', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-user-id': curUser },
          body: JSON.stringify({ gameId: 'roulette', userId: curUser }),
        })
          .then((res) => res.json())
          .then((data) => {
            if (typeof data?.userCoins === 'number') {
              const curBal = useRouletteStore.getState().balance;
              if (curBal !== data.userCoins) {
                useRouletteStore.getState().resetBalance(data.userCoins);
                useGameStore.getState().resetBalance(data.userCoins);
                try {
                  localStorage.setItem('playin_user_coins', String(data.userCoins));
                  localStorage.setItem('playin_wallet_balance', String(data.userCoins));
                  localStorage.setItem('roulette_balance', String(data.userCoins));
                  localStorage.setItem('playin_coins', String(data.userCoins));
                  window.dispatchEvent(new CustomEvent('playin_balance_updated', { detail: data.userCoins }));
                } catch {}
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
    <div
      id="roulette-main-box"
      className="relative w-full h-full overflow-hidden bg-black select-none text-white flex flex-col justify-between font-sans"
    >
      {/* 1. Embedded Live Dealer Video Stage & 3D Wheel */}
      <LiveDealerStage viewMode={viewMode} />

      {/* 2. Top Navigation Bar (with center badge removed and main-box fullscreen) */}
      <RoyalRouletteHeader
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode((prev) => (prev === 'video' ? '3d' : 'video'))}
        onQuit={onQuit}
      />

      {/* 3. VERTICAL CASINO COINS ON TOP OF VIDEO TOWARDS LEFT SIDE */}
      <div className="absolute left-2 sm:left-4 top-[48%] -translate-y-1/2 z-20 pointer-events-auto">
        <RoyalChipSelector orientation="vertical" />
      </div>

      {/* 4. VERTICAL ZERO, VOISINS, ORPHELINS, TIERS ON TOP OF VIDEO TOWARDS RIGHT SIDE */}
      <div className="absolute right-2 sm:right-4 top-[48%] -translate-y-1/2 z-20 pointer-events-auto">
        <RouletteRacetrack orientation="vertical" />
      </div>

      {/* 5. Lower Third Stage: In-Game Balance (Left) + Clean Betting Board Felt (Center) + Controls (Right) */}
      <div className="relative z-20 w-full px-2 sm:px-4 md:px-6 pb-2 flex flex-col items-center pointer-events-none mt-auto">

        <div className="w-full flex items-end justify-center md:justify-between gap-2 sm:gap-4 pointer-events-none">
          {/* Left: In-Game Balance & Bet Pills (Clean layout with multiplier boxes removed) */}
          <div className="hidden md:flex flex-col items-start gap-2 shrink-0 pointer-events-auto">
            <div className="flex items-center gap-1.5 text-[10px] font-bold">
              <div className="px-2 py-0.5 rounded-lg bg-black/85 border border-white/15 backdrop-blur-md">
                <span className="text-neutral-400">BALANCE </span>
                <span className="text-white font-mono">₹{balance.toLocaleString()}</span>
              </div>
              <div className="px-2 py-0.5 rounded-lg bg-black/85 border border-white/15 backdrop-blur-md">
                <span className="text-neutral-400">BET </span>
                <span className="text-amber-400 font-mono">₹{totalBet.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Center: Sleek Clean Glass Betting Board Felt (Clean board, no multiplier boxes, no bottom chips clutter) */}
          <div className="flex-1 max-w-[620px] flex justify-center pointer-events-auto">
            <RoyalBettingBoard luckyMultipliers={{}} hideBottomChips={true} />
          </div>

          {/* Right: Stage View Mode & Lobby Controls */}
          <div className="hidden md:flex flex-col items-end gap-1.5 shrink-0 pointer-events-auto">
            <div className="flex items-center gap-1.5 mt-1">
              <button
                type="button"
                onClick={() => setViewMode((prev) => (prev === 'video' ? '3d' : 'video'))}
                className="px-2.5 py-1 rounded-full bg-black/75 hover:bg-black/95 border border-white/20 text-neutral-300 hover:text-white text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-lg active:scale-95"
              >
                + TABLE
              </button>
              <button
                type="button"
                onClick={onQuit}
                className="px-2.5 py-1 rounded-full bg-black/75 hover:bg-black/95 border border-white/20 text-neutral-300 hover:text-white text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-lg active:scale-95"
              >
                LOBBY
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Live Game Broadcast Graphics & Transitions System (Plays at 20s before video ends) */}
      <BroadcastController gameId="roulette" />
      <BroadcastOverlay />

      {/* 7. Overlays, Modals & Celebration Effects */}
      <WinningBadge />
      <StatsSheet />
      <SettingsModal />
      <AccountModal />
      <RequestCoinsModal />
    </div>
  );
}
