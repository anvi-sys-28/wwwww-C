import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { useRouletteStore } from '@/lib/roulette/useRouletteStore';
import { RouletteWheel3D } from '@/components/roulette/RouletteWheel3D';
import { RouletteArcRevealBadge } from './RouletteArcRevealBadge';
import { useBroadcast } from '@/components/broadcast';

interface LiveDealerStageProps {
  viewMode: 'video' | '3d';
}

export const AVAILABLE_ROULETTE_NUMBERS = [
  1, 2, 3, 7, 8, 9, 10, 11, 13, 14, 15, 18, 20, 21, 22, 26, 27, 29, 31, 33, 34
];

const BETS_CLOSED_ANIMATION_DURATION_MS = 2800;

export function LiveDealerStage({ viewMode }: LiveDealerStageProps) {
  const emptyVideoRef = useRef<HTMLVideoElement | null>(null);
  const spinVideoRef = useRef<HTMLVideoElement | null>(null);
  const startVideoRef = useRef<HTMLVideoElement | null>(null);

  // Store state
  const winningNumber = useRouletteStore((s) => s.winningNumber);
  const isResultRevealed = useRouletteStore((s) => s.isResultRevealed);
  const setResultRevealed = useRouletteStore((s) => s.setResultRevealed);
  const livePhase = useRouletteStore((s) => s.livePhase);
  const liveRoundId = useRouletteStore((s) => s.liveRoundId);
  const liveTimeRemaining = useRouletteStore((s) => s.liveTimeRemaining);
  const recentNumbers = useRouletteStore((s) => s.recentNumbers);
  const setAdminTargetNumber = useRouletteStore((s) => s.setAdminTargetNumber);

  // Local UI state
  const [showArc, setShowArc] = useState(false);
  const [isEmptyVideoLoaded, setIsEmptyVideoLoaded] = useState(false);
  const [isSpinVideoLoaded, setIsSpinVideoLoaded] = useState(false);
  const [isStartVideoLoaded, setIsStartVideoLoaded] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<number | 'auto'>('auto');
  const [betsClosedActive, setBetsClosedActive] = useState(false);
  const broadcast = useBroadcast();

  // On mount: sync target number from backend immediately
  useEffect(() => {
    fetch('/api/casino/roulette/live')
      .then((res) => res.json())
      .then((data) => {
        if (typeof data?.winningNumber === 'number') {
          useRouletteStore.setState({ winningNumber: data.winningNumber });
        }
      })
      .catch(() => {});
  }, []);

  // Strict transition tracker to ensure each broadcast fires ONLY ONCE per round
  const broadcastTrackerRef = useRef<{
    betsOpen: number | null;
    betsClosed: number | null;
    roundComplete: number | null;
    nextRound: number | null;
  }>({
    betsOpen: null,
    betsClosed: null,
    roundComplete: null,
    nextRound: null,
  });

  // Compute effective winning number for the current round
  const effectiveWinningNumber = useMemo(() => {
    // 1. High priority: User selected target in admin panel
    if (selectedTarget !== 'auto' && AVAILABLE_ROULETTE_NUMBERS.includes(selectedTarget)) {
      return selectedTarget;
    }
    // 2. High priority: Live server synchronized winning number (e.g. 22)
    if (typeof winningNumber === 'number' && AVAILABLE_ROULETTE_NUMBERS.includes(winningNumber)) {
      return winningNumber;
    }
    // 3. Fallback: recent history number or default 22
    const foundRecent = recentNumbers.find((n) => AVAILABLE_ROULETTE_NUMBERS.includes(n));
    return foundRecent ?? 22;
  }, [winningNumber, selectedTarget, recentNumbers]);

  const isBetting = livePhase === 'betting';
  const isSpinning = livePhase === 'spinning';
  const isSettled = livePhase === 'settled';

  // Calculate elapsed time in spinning phase (from 0s up to 28s)
  const elapsedInSpin = Math.max(0, 28.0 - liveTimeRemaining);

  // BETS CLOSED animation window: lasts BETS_CLOSED_ANIMATION_DURATION_MS (2.8s) after bets close
  const isInBetsClosedWindow = isSpinning && (betsClosedActive || elapsedInSpin < 2.8);

  // empty.mp4 plays during betting AND while BETS CLOSED animation is playing
  const isPlayingEmptyVideo = isBetting || isInBetsClosedWindow;

  // Number video plays ONLY AFTER BETS CLOSED animation is completed!
  const isPlayingSpinVideo = isSpinning && !isInBetsClosedWindow;

  // start.mp4 plays during settled phase to bridge seamlessly into next round
  const isPlayingStartVideo = isSettled;

  // Ball lands strictly after the ball in the video actually lands on the number (duration - 1.5s)
  const shouldShowArc = (showArc || isResultRevealed) && isPlayingSpinVideo;

  const spinVideoSrc = `/videos/roulette/${effectiveWinningNumber}.mp4`;
  const emptyVideoSrc = `/videos/roulette/empty.mp4`;
  const startVideoSrc = `/videos/roulette/start.mp4`;

  // Synchronize videos & broadcast phases with live roulette game phases
  useEffect(() => {
    if (viewMode !== 'video') return;

    const emptyVid = emptyVideoRef.current;
    const spinVid = spinVideoRef.current;
    const startVid = startVideoRef.current;

    if (isBetting) {
      // 1. BETS OPEN NOW + empty.mp4
      setShowArc(false);
      setResultRevealed(false);
      setBetsClosedActive(false);

      if (startVid && !startVid.paused) {
        startVid.pause();
        startVid.currentTime = 0;
      }

      if (emptyVid) {
        if (emptyVid.paused) {
          emptyVid.currentTime = 0;
          emptyVid.play().catch(() => {
            emptyVid.muted = true;
            emptyVid.play().catch(() => {});
          });
        }
      }

      if (spinVid && !spinVid.paused) {
        spinVid.pause();
        spinVid.currentTime = 0;
      }

      // Fire "BETS OPEN NOW" broadcast (ONLY ONCE per round)
      if (broadcastTrackerRef.current.betsOpen !== liveRoundId) {
        broadcastTrackerRef.current.betsOpen = liveRoundId;
        broadcast.play('bets-open', { duration: 3200 });
      }
    } else if (isSpinning) {
      // 2. BETS CLOSED animation starts, empty.mp4 plays TILL IT COMPLETES
      if (startVid && !startVid.paused) {
        startVid.pause();
      }

      if (broadcastTrackerRef.current.betsClosed !== liveRoundId) {
        broadcastTrackerRef.current.betsClosed = liveRoundId;
        setBetsClosedActive(true);
        broadcast.play('bets-closed', { duration: BETS_CLOSED_ANIMATION_DURATION_MS });

        // When BETS CLOSED animation finishes, transition to number video
        setTimeout(() => {
          setBetsClosedActive(false);
        }, BETS_CLOSED_ANIMATION_DURATION_MS);
      }

      if (isInBetsClosedWindow) {
        // TILL BETS CLOSED COMPLETES: empty.mp4 continues playing
        setShowArc(false);
        setResultRevealed(false);
        if (emptyVid && emptyVid.paused) {
          emptyVid.play().catch(() => {
            emptyVid.muted = true;
            emptyVid.play().catch(() => {});
          });
        }
        if (spinVid && !spinVid.paused) {
          spinVid.pause();
          spinVid.currentTime = 0;
        }
      } else {
        // AFTER BETS CLOSED COMPLETES: number video starts playing from 0.0s!
        if (emptyVid && !emptyVid.paused) {
          emptyVid.pause();
        }

        if (spinVid) {
          // Video time starts at 0 right after the 2.8s BETS CLOSED animation completes
          const videoPlayTime = Math.max(0, Math.min(25.0, elapsedInSpin - 2.8));
          if (Math.abs(spinVid.currentTime - videoPlayTime) > 1.5) {
            try {
              spinVid.currentTime = videoPlayTime;
            } catch {}
          }

          if (spinVid.paused) {
            spinVid.play().catch(() => {
              spinVid.muted = true;
              spinVid.play().catch(() => {});
            });
          }
        }
      }
    } else if (isSettled) {
      // 3. SETTLED: start.mp4 plays seamlessly to bridge the gap before BETS OPEN NOW!
      setBetsClosedActive(false);
      setShowArc(false);

      if (spinVid && !spinVid.paused) {
        spinVid.pause();
      }
      if (emptyVid && !emptyVid.paused) {
        emptyVid.pause();
      }

      if (startVid) {
        if (startVid.paused) {
          startVid.currentTime = 0;
          startVid.play().catch(() => {
            startVid.muted = true;
            startVid.play().catch(() => {});
          });
        }
      }

      // Fire "NEXT ROUND" broadcast (ONLY ONCE per round, during settlement)
      if (broadcastTrackerRef.current.nextRound !== liveRoundId && !broadcast.isPlaying) {
        broadcastTrackerRef.current.nextRound = liveRoundId;
        broadcast.play('next-round', { duration: 2800 });
      }
    }
  }, [
    livePhase,
    liveRoundId,
    liveTimeRemaining,
    viewMode,
    broadcast,
    isBetting,
    isSpinning,
    isSettled,
    isInBetsClosedWindow,
    elapsedInSpin,
  ]);

  // Track spin video playback time: trigger arc reveal & ROUND COMPLETE at the last 1 second of video
  const handleSpinTimeUpdate = useCallback(() => {
    const video = spinVideoRef.current;
    if (!video || !isPlayingSpinVideo) return;

    const duration = video.duration && !isNaN(video.duration) && video.duration > 0 ? video.duration : 23.0;
    
    // The ball in the video visibly enters and settles into the pocket at duration - 1.5s
    const isBallLanded = video.currentTime >= Math.max(0, duration - 1.5) || isSettled;

    // Arc HUD & betting felt reveal ONLY AFTER ball lands in pocket!
    if (isBallLanded) {
      setShowArc(true);
      setResultRevealed(true);
    }

    // Exactly at the last 1 second of the number video:
    // e.g. 23s video -> 22s; 24s video -> 23s; 19s video -> 18s; 22s video -> 21s; 21s video -> 20s
    const triggerAtLastOneSecond = Math.max(0, duration - 1.0);

    // Trigger "ROUND COMPLETE" at the last 1 second of video (ONLY ONCE per round)
    if (
      isSpinning &&
      video.currentTime >= triggerAtLastOneSecond &&
      broadcastTrackerRef.current.roundComplete !== liveRoundId
    ) {
      broadcastTrackerRef.current.roundComplete = liveRoundId;
      broadcast.play('round-complete', {
        duration: 2800,
        payload: { winningNumber: effectiveWinningNumber, videoDuration: duration },
      });
    }
  }, [isSpinning, isSettled, liveRoundId, broadcast, effectiveWinningNumber, isPlayingSpinVideo, setResultRevealed]);

  // Admin target selection
  const handleSelectTarget = (num: number | 'auto') => {
    setSelectedTarget(num);
    setAdminTargetNumber(num);
    setAdminMenuOpen(false);

    if (num !== 'auto') {
      useRouletteStore.setState({ winningNumber: num });
    }
  };

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden select-none bg-[#090b10] z-0">
      {/* Luxury Casino Hall Backdrop */}
      <img
        src="/gp.webp"
        alt="Casino Ballroom Stage"
        className="absolute inset-0 w-full h-full object-cover object-center filter brightness-[0.4] contrast-[1.1] pointer-events-none"
      />

      {/* 1. Realistic Video Wheel Mode */}
      {viewMode === 'video' && (
        <div className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-none">
          <div className="relative w-full h-full max-w-[1920px] flex items-center justify-center overflow-hidden">
            {/* Video A: empty.mp4 (Plays continuously during betting phase AND while BETS CLOSED animation plays) */}
            <video
              ref={emptyVideoRef}
              src={emptyVideoSrc}
              preload="auto"
              muted
              loop
              playsInline
              onLoadedData={() => setIsEmptyVideoLoaded(true)}
              className={`absolute inset-0 w-full h-full object-contain object-center transition-opacity duration-500 ${
                isPlayingEmptyVideo && isEmptyVideoLoaded ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            />

            {/* Video B: Number video (e.g. 22.mp4) - Starts playing AFTER BETS CLOSED animation completes */}
            <video
              ref={spinVideoRef}
              src={spinVideoSrc}
              preload="auto"
              muted
              playsInline
              onTimeUpdate={handleSpinTimeUpdate}
              onEnded={() => {
                setShowArc(true);
                setResultRevealed(true);
              }}
              onLoadedData={() => setIsSpinVideoLoaded(true)}
              className={`absolute inset-0 w-full h-full object-contain object-center transition-opacity duration-500 ${
                isPlayingSpinVideo && isSpinVideoLoaded ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            />

            {/* Video C: start.mp4 - Seamlessly bridges the gap after round completes until next bet opens (NO EMPTY BACKGROUND) */}
            <video
              ref={startVideoRef}
              src={startVideoSrc}
              preload="auto"
              muted
              playsInline
              onLoadedData={() => setIsStartVideoLoaded(true)}
              className={`absolute inset-0 w-full h-full object-contain object-center transition-opacity duration-500 ${
                isPlayingStartVideo ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            />

            {/* Semicircle Arc Reveal Badge - Positioned over center spindle */}
            <div
              className={`absolute z-30 transition-opacity duration-300 pointer-events-none ${
                shouldShowArc ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                top: '43.8%',
                left: '51.2%',
                transform: 'translate(-50%, -70%)',
              }}
            >
              <RouletteArcRevealBadge
                winningNumber={effectiveWinningNumber}
                show={shouldShowArc}
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. 3D Interactive WebGL Wheel Mode */}
      {viewMode === '3d' && (
        <div className="absolute inset-0 w-full h-full pointer-events-auto z-10">
          <RouletteWheel3D />
        </div>
      )}

      {/* Studio Lighting & Soft Bottom Vignette for Betting Board Felt */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/35 pointer-events-none z-10" />
      <div className="absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-[#0d0d0d] via-[#0d0d0d]/80 to-transparent pointer-events-none z-10" />

      {/* 3. Sleek Floating Admin / Dealer Target Controller */}
      <div className="absolute top-14 left-36 sm:left-44 z-40 pointer-events-auto">
        <div className="relative">
          <button
            onClick={() => setAdminMenuOpen(!adminMenuOpen)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#141414]/90 hover:bg-[#1c1c1c] border border-amber-500/40 text-xs font-semibold text-amber-300 shadow-lg backdrop-blur-md transition-all active:scale-95 cursor-pointer"
            title="Admin Target Selector: Predetermine winning number & video"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="tracking-wide">ADMIN: {selectedTarget === 'auto' ? 'AUTO' : `#${selectedTarget}`}</span>
            <svg
              className={`w-3.5 h-3.5 text-amber-400/80 transition-transform duration-200 ${
                adminMenuOpen ? 'rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* Collapsible Dropdown Palette for 21 Available Videos */}
          {adminMenuOpen && (
            <div className="absolute top-full left-0 mt-2 w-72 sm:w-80 p-3 rounded-xl bg-[#121212]/95 border border-amber-500/30 shadow-2xl backdrop-blur-xl z-50 text-white animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                  Admin Target Pocket
                </span>
                <span className="text-[10px] text-zinc-400">
                  {AVAILABLE_ROULETTE_NUMBERS.length} Videos Loaded
                </span>
              </div>

              <p className="text-[11px] text-zinc-300 mb-2 leading-relaxed">
                Choose the landing number. The video clip for that number will play and reveal the matching arc HUD:
              </p>

              {/* Auto Option */}
              <button
                onClick={() => handleSelectTarget('auto')}
                className={`w-full mb-2 py-1.5 px-3 rounded text-xs font-bold transition-all cursor-pointer ${
                  selectedTarget === 'auto'
                    ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                    : 'bg-[#202020] hover:bg-[#282828] text-zinc-300 border border-white/5'
                }`}
              >
                Auto (Server Cycle Rotation)
              </button>

              {/* Grid of 21 Available Numbers */}
              <div className="grid grid-cols-7 gap-1.5 max-h-48 overflow-y-auto pr-1">
                {AVAILABLE_ROULETTE_NUMBERS.map((num) => {
                  const isSelected = selectedTarget === num;
                  const isRed = [1, 3, 7, 9, 14, 18, 21, 27, 34].includes(num);
                  return (
                    <button
                      key={num}
                      onClick={() => handleSelectTarget(num)}
                      className={`h-7 rounded text-xs font-black transition-all flex items-center justify-center cursor-pointer ${
                        isSelected
                          ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-black scale-105 z-10 font-black'
                          : 'opacity-85 hover:opacity-100 hover:scale-105'
                      } ${
                        isRed
                          ? 'bg-gradient-to-b from-red-600 to-red-800 text-white'
                          : 'bg-gradient-to-b from-neutral-800 to-neutral-950 text-white'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-zinc-400">
                <span>Phase: <strong className="text-amber-300 uppercase">{livePhase}</strong></span>
                <span>Time: <strong className="text-white">{liveTimeRemaining}s</strong></span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
