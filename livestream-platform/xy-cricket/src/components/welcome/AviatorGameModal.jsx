import React, { useState, useEffect, useRef } from 'react';
import { X, Plane, Flame, Award, DollarSign, RotateCcw } from 'lucide-react';
import { casinoAudio } from '../../utils/casinoAudio';

export default function AviatorGameModal({
  isOpen,
  onClose,
  walletBalance,
  onUpdateWallet
}) {
  const [gameState, setGameState] = useState('idle'); // 'idle' | 'running' | 'crashed' | 'cashed_out'
  const [multiplier, setMultiplier] = useState(1.00);
  const [betStake, setBetStake] = useState(100);
  const [crashPoint, setCrashPoint] = useState(2.5);
  const [history, setHistory] = useState([1.84, 3.20, 1.15, 12.40, 2.05, 4.88]);
  const animationRef = useRef(null);

  useEffect(() => {
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const startFlight = () => {
    if (gameState === 'running') return;
    if (betStake > walletBalance) {
      alert('Insufficient demo wallet balance!');
      return;
    }

    casinoAudio.playOddsClick();
    onUpdateWallet(-betStake);

    setGameState('running');
    setMultiplier(1.00);

    // Random crash point between 1.20 and 7.50
    const point = +(1.15 + Math.random() * 5.5).toFixed(2);
    setCrashPoint(point);

    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = (now - startTime) / 1000;
      // Exponential curve
      const current = +(1.00 + 0.3 * Math.pow(elapsed, 1.6)).toFixed(2);

      if (current >= point) {
        setMultiplier(point);
        setGameState('crashed');
        setHistory((prev) => [point, ...prev.slice(0, 5)]);
        casinoAudio.playFirecracker();
      } else {
        setMultiplier(current);
        animationRef.current = requestAnimationFrame(tick);
      }
    };

    animationRef.current = requestAnimationFrame(tick);
  };

  const cashOut = () => {
    if (gameState !== 'running') return;
    cancelAnimationFrame(animationRef.current);

    const winAmount = +(betStake * multiplier).toFixed(2);
    setGameState('cashed_out');
    setHistory((prev) => [multiplier, ...prev.slice(0, 5)]);
    casinoAudio.playCasinoFanfare();
    casinoAudio.playCoinShower();
    onUpdateWallet(winAmount);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-xl bg-[#161616] border border-[#2b2b2b] rounded-2xl p-6 shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#242424]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-md shadow-red-600/40">
              <Plane className="w-5 h-5 -rotate-45" />
            </div>
            <div>
              <span className="text-sm font-black text-white tracking-wider uppercase block leading-none">
                AVIATOR CRASH
              </span>
              <span className="text-[10px] text-red-400 font-mono font-bold tracking-widest uppercase">
                SPRIBE MULTIPLIER
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-[#202020] text-slate-300 hover:text-white transition-colors border border-[#2b2b2b]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Multiplier History Strip */}
        <div className="flex items-center gap-1.5 py-2 overflow-x-auto no-scrollbar">
          <span className="text-[10px] text-slate-500 uppercase font-mono mr-1">Rounds:</span>
          {history.map((h, i) => (
            <span
              key={i}
              className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded ${
                h >= 2.0
                  ? 'bg-purple-900/60 text-purple-300 border border-purple-600/40'
                  : 'bg-neutral-800 text-neutral-300 border border-neutral-700'
              }`}
            >
              {h.toFixed(2)}x
            </span>
          ))}
        </div>

        {/* Flight Radar Screen */}
        <div className="relative h-56 bg-[#0d0d0d] rounded-xl border border-[#242424] my-3 flex items-center justify-center overflow-hidden">
          {/* Grid lines */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#202020_1px,transparent_1px),linear-gradient(to_bottom,#202020_1px,transparent_1px)] bg-[size:2rem_2rem] opacity-30 pointer-events-none" />

          {/* Plane Flying Path Graphic */}
          {gameState === 'running' && (
            <div
              className="absolute transition-all duration-75 text-red-500 drop-shadow-[0_0_12px_rgba(239,68,68,0.8)]"
              style={{
                left: `${Math.min(80, 20 + multiplier * 12)}%`,
                bottom: `${Math.min(75, 15 + multiplier * 10)}%`,
                transform: 'rotate(-25deg)'
              }}
            >
              <Plane className="w-12 h-12" />
            </div>
          )}

          {/* Big Multiplier Display */}
          <div className="relative z-10 text-center">
            {gameState === 'crashed' ? (
              <div>
                <span className="text-4xl sm:text-5xl font-black text-rose-500 font-mono tracking-tight block animate-pulse">
                  FLEW AWAY!
                </span>
                <span className="text-xl font-bold font-mono text-slate-400 mt-1 block">
                  @ {multiplier.toFixed(2)}x
                </span>
              </div>
            ) : gameState === 'cashed_out' ? (
              <div>
                <span className="text-4xl sm:text-5xl font-black text-emerald-400 font-mono tracking-tight block">
                  CASHED OUT!
                </span>
                <span className="text-xl font-bold font-mono text-yellow-300 mt-1 block">
                  Won ₹{(betStake * multiplier).toFixed(2)} (+{multiplier.toFixed(2)}x)
                </span>
              </div>
            ) : (
              <span className="text-5xl sm:text-6xl font-black text-white font-mono tracking-tighter drop-shadow-[0_0_20px_rgba(255,222,0,0.3)]">
                {multiplier.toFixed(2)}x
              </span>
            )}
          </div>
        </div>

        {/* Betting / Cash Out Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {/* Stake Input */}
          <div className="bg-[#181818] p-3 rounded-xl border border-[#262626]">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Stake Amount</span>
              <span className="font-mono text-slate-300">INR</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                disabled={gameState === 'running'}
                value={betStake}
                onChange={(e) => setBetStake(Math.max(10, parseFloat(e.target.value) || 0))}
                className="w-full bg-[#121212] border border-[#2b2b2b] rounded-lg px-3 py-1.5 text-sm font-mono font-bold text-white focus:outline-none"
              />
              <button
                disabled={gameState === 'running'}
                onClick={() => setBetStake((s) => s * 2)}
                className="px-2.5 py-1.5 rounded-lg bg-[#202020] border border-[#2b2b2b] text-xs font-bold text-slate-200 hover:text-white"
              >
                2x
              </button>
            </div>
          </div>

          {/* Action Button: BET or CASH OUT */}
          <div>
            {gameState === 'running' ? (
              <button
                onClick={cashOut}
                className="w-full h-full min-h-[52px] rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-yellow-400 hover:to-amber-300 text-black font-black uppercase text-base tracking-wider shadow-xl shadow-yellow-500/30 transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
              >
                <span>CASH OUT</span>
                <span className="text-xs font-mono font-bold">
                  ₹{(betStake * multiplier).toFixed(2)} INR
                </span>
              </button>
            ) : (
              <button
                onClick={startFlight}
                className="w-full h-full min-h-[52px] rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white font-black uppercase text-base tracking-wider shadow-xl shadow-emerald-500/25 transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
              >
                <span>BET FLIGHT</span>
                <span className="text-xs font-mono font-semibold opacity-90">
                  Stake: ₹{betStake} INR
                </span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
