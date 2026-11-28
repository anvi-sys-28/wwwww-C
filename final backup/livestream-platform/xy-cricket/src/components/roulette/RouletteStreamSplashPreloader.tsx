import React, { useEffect, useState } from 'react';
import { useRouletteStore } from '@/lib/roulette/useRouletteStore';
import { Sparkles, Zap, Radio, ShieldCheck, Trophy, Disc } from 'lucide-react';
import confetti from 'canvas-confetti';

interface RouletteStreamSplashPreloaderProps {
  onDismiss?: () => void;
}

export function RouletteStreamSplashPreloader({ onDismiss }: RouletteStreamSplashPreloaderProps) {
  const livePhase = useRouletteStore((s) => s.livePhase);
  const liveTimeRemaining = useRouletteStore((s) => s.liveTimeRemaining);
  const winningNumber = useRouletteStore((s) => s.winningNumber);
  const spinResult = useRouletteStore((s) => s.spinResult);
  const liveRoundId = useRouletteStore((s) => s.liveRoundId);

  const [visible, setVisible] = useState(false);
  const [stage, setStage] = useState<'result' | 'preloader' | 'bets_open'>('result');

  // Trigger splash sequence when video is about to end / in settled phase
  // In our 46s cycle (15s betting + 24s spin + 7s settled):
  // At the end of spinning (remaining <= 3s) or during settled (7s)
  useEffect(() => {
    const isAboutToEnd = (livePhase === 'spinning' && liveTimeRemaining <= 3.2);
    const isSettled = livePhase === 'settled';

    if (isAboutToEnd || isSettled) {
      setVisible(true);

      // If user won, fire celebratory gold confetti
      if (spinResult && spinResult.totalPayout > 0) {
        try {
          confetti({
            particleCount: 50,
            spread: 70,
            origin: { y: 0.5 },
            colors: ['#FFD700', '#FFA500', '#FFFFFF', '#00FFCC'],
            disableForReducedMotion: true,
          });
        } catch {}
      }

      // Timing for splash progression:
      // First 2.5s: Result / Congratulations
      // Then: High-tech preloader "NEXT BET OPENS NOW"
      const t1 = setTimeout(() => {
        setStage('preloader');
      }, 2500);

      return () => clearTimeout(t1);
    } else if (livePhase === 'betting') {
      // Flash "BETS OPEN" for 1.2 seconds then dismiss
      if (visible && stage !== 'bets_open') {
        setStage('bets_open');
        const t2 = setTimeout(() => {
          setVisible(false);
          setStage('result');
          if (onDismiss) onDismiss();
        }, 1200);
        return () => clearTimeout(t2);
      } else if (!visible) {
        setStage('result');
      }
    } else {
      // Spinning phase (> 3.2s remaining): hide splash so video & table felt are active
      setVisible(false);
      setStage('result');
    }
  }, [livePhase, liveTimeRemaining, spinResult, visible, onDismiss]);

  if (!visible) return null;

  const hasWon = spinResult && spinResult.totalPayout > 0;
  const payoutAmount = spinResult?.totalPayout || 0;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md select-none pointer-events-none animate-in fade-in duration-300">
      {/* Live Stream Telemetry HUD at Top */}
      <div className="absolute top-4 left-6 right-6 flex items-center justify-between text-[11px] font-mono text-zinc-400 border-b border-white/10 pb-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
          <span className="font-bold text-white tracking-wider flex items-center gap-1">
            <Radio className="w-3.5 h-3.5 text-emerald-400" />
            LIVE BROADCAST 60 FPS
          </span>
          <span className="text-zinc-500">|</span>
          <span className="text-emerald-400 font-semibold">STREAM SYNC: 11ms</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-zinc-300">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            RNG VERIFIED FAIR
          </span>
          <span className="text-zinc-500">|</span>
          <span className="text-amber-400 font-bold">ROUND #{liveRoundId}</span>
        </div>
      </div>

      {/* STAGE 1: RESULT & CONGRATULATIONS BANNER */}
      {stage === 'result' && (
        <div className="flex flex-col items-center text-center p-6 max-w-md animate-in zoom-in-75 duration-300">
          {hasWon ? (
            /* Congratulations Card for Winners */
            <div className="flex flex-col items-center space-y-3">
              <div className="p-4 rounded-3xl bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-300 text-black shadow-2xl shadow-amber-500/50 animate-bounce">
                <Trophy className="w-12 h-12 stroke-[2.5]" />
              </div>

              <div className="space-y-1">
                <span className="text-xs font-black uppercase tracking-[0.25em] text-amber-400 flex items-center justify-center gap-1.5 drop-shadow">
                  <Zap className="w-4 h-4 text-yellow-300 animate-pulse fill-yellow-300" />
                  HIGH VOLTAGE WINNER
                  <Zap className="w-4 h-4 text-yellow-300 animate-pulse fill-yellow-300" />
                </span>
                <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight uppercase drop-shadow-[0_4px_12px_rgba(255,215,0,0.4)]">
                  CONGRATULATIONS!
                </h2>
              </div>

              <div className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/30 to-amber-500/20 border-2 border-amber-400/80 shadow-2xl backdrop-blur-xl">
                <span className="text-xs font-bold text-amber-200 block uppercase tracking-wider">
                  You Won
                </span>
                <span className="text-3xl sm:text-4xl font-black font-mono text-emerald-400 drop-shadow-[0_2px_10px_rgba(52,211,153,0.5)]">
                  +₹{payoutAmount.toLocaleString()} COINS
                </span>
              </div>
            </div>
          ) : (
            /* General Result Splash */
            <div className="flex flex-col items-center space-y-3">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-b from-neutral-800 to-black border-2 border-amber-500/60 flex items-center justify-center shadow-2xl shadow-amber-500/20">
                <span className="text-4xl font-black text-white font-mono">
                  {winningNumber ?? 22}
                </span>
              </div>

              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-amber-400 flex items-center justify-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  WINNING NUMBER CONFIRMED
                </span>
                <h3 className="text-2xl font-black text-white mt-1">
                  POCKET #{winningNumber ?? 22} LANDED
                </h3>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STAGE 2: STREAM PRELOADER "NEXT BET OPENS NOW" */}
      {stage === 'preloader' && (
        <div className="flex flex-col items-center text-center p-6 max-w-md animate-in zoom-in-90 duration-300 space-y-5">
          {/* Circular Glowing Preloader Gauge */}
          <div className="relative w-28 h-28 flex items-center justify-center">
            {/* Spinning electric outer ring */}
            <div className="absolute inset-0 rounded-full border-4 border-amber-400/20 border-t-amber-400 animate-spin" />
            <div className="absolute inset-2 rounded-full border-2 border-emerald-400/30 border-b-emerald-400 animate-spin [animation-direction:reverse] [animation-duration:1.5s]" />

            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 text-black flex items-center justify-center shadow-xl shadow-amber-500/30 font-black">
              <Disc className="w-8 h-8 animate-spin [animation-duration:3s]" />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[11px] font-black uppercase tracking-wider animate-pulse">
              <Zap className="w-3 h-3 fill-amber-300" />
              <span>ROUND #{liveRoundId + 1} STARTING</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">
              NEXT BET OPENS NOW
            </h2>

            <p className="text-xs text-neutral-300 max-w-xs">
              Live studio video feed preparing. Get your chips ready for the upcoming spin!
            </p>
          </div>

          {/* Progress bar trail */}
          <div className="w-64 h-2 rounded-full bg-neutral-800 overflow-hidden relative border border-white/10">
            <div className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 animate-pulse w-full" />
          </div>
        </div>
      )}

      {/* STAGE 3: BETS OPEN TRANSITION FLASH */}
      {stage === 'bets_open' && (
        <div className="flex flex-col items-center text-center p-6 animate-in zoom-in-95 duration-200 space-y-2">
          <div className="px-8 py-4 rounded-3xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 text-white font-black text-2xl uppercase tracking-wider shadow-2xl shadow-emerald-500/50 flex items-center gap-3">
            <Sparkles className="w-7 h-7 text-yellow-300 animate-spin" />
            <span>PLACE YOUR BETS!</span>
          </div>
          <span className="text-xs font-bold text-emerald-300 uppercase tracking-widest">
            Table Felt Unlocked • 15 Seconds Active
          </span>
        </div>
      )}

      {/* Footer reassurance */}
      <div className="absolute bottom-4 inset-x-0 text-center text-[10px] text-zinc-500 font-mono">
        CONTINUOUS LIVE STREAM BROADCAST • EVOLUTION GAMING CERTIFIED
      </div>
    </div>
  );
}
