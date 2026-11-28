import React, { useState } from 'react';
import {
  Trash2,
  AlertTriangle,
  Gift,
  Info,
  CheckCircle,
  X,
  Lock,
  ArrowRight,
  Ticket,
  Receipt,
  Clock
} from 'lucide-react';
import { casinoAudio } from '../../utils/casinoAudio';

export default function ParimatchBetslip({
  bets = [],
  myBets = [],
  onRemoveBet,
  onClearAllBets,
  betAmount,
  setBetAmount,
  isLoggedIn,
  onPlaceBet,
  onOpenLogin,
  walletBalance,
  isOpen,
  onCloseMobile
}) {
  const [activeMainTab, setActiveMainTab] = useState('betslip'); // 'betslip' | 'mybets'
  const [betMode, setBetMode] = useState('single'); // 'single' | 'parlay' | 'system'
  const [successMessage, setSuccessMessage] = useState(null);

  const STAKE_PRESETS = [100, 200, 1000];

  // Calculate total odds & potential win
  const totalOdds = bets.reduce((acc, b) => {
    const val = parseFloat(b.odds) || 1.0;
    if (betMode === 'parlay') {
      return acc * val;
    }
    return acc + val;
  }, betMode === 'parlay' ? 1.0 : 0);

  const averageOdds =
    bets.length > 0
      ? betMode === 'parlay'
        ? totalOdds
        : totalOdds / bets.length
      : 1.61;
  const potentialWin = (betAmount * averageOdds).toFixed(2);

  const handleQuickStake = (amount) => {
    casinoAudio.playOddsClick();
    setBetAmount(amount);
  };

  const handleAllIn = () => {
    casinoAudio.playOddsClick();
    setBetAmount(walletBalance > 0 ? walletBalance : 5000);
  };

  const handleExecuteBet = () => {
    if (!isLoggedIn) {
      onOpenLogin();
      return;
    }

    if (bets.length === 0) return;

    if (betAmount > walletBalance) {
      alert('Insufficient wallet balance! Please refill or lower your stake.');
      return;
    }

    casinoAudio.playBetPlaced();
    onPlaceBet(betAmount, potentialWin, bets);

    setSuccessMessage(`✅ Bet placed successfully! Stake: ₹${betAmount} INR`);
    setTimeout(() => {
      setSuccessMessage(null);
    }, 4500);
  };

  return (
    <aside
      className={`relative fixed lg:sticky top-14 sm:top-16 right-0 z-30 h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)] w-72 sm:w-80 shrink-0 border-l border-[#242424] flex flex-col justify-between overflow-y-auto no-scrollbar transition-transform duration-300 ease-in-out bg-[#121212] ${
        isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
      }`}
    >
      {/* Luxury Wallpaper */}
      <div
        className="absolute inset-0 pointer-events-none z-0 bg-cover bg-no-repeat opacity-40"
        style={{
          backgroundImage: `url('/images/betslip-bg.webp')`,
          backgroundPosition: 'right bottom'
        }}
      />

      {/* Content wrapper */}
      <div className="relative z-10 flex flex-col justify-between h-full">
        <div>
          {/* Top Main Tab Header: Betslip | My bets */}
          <div className="border-b border-[#242424] bg-[#161616]/98 backdrop-blur-md flex items-center justify-between px-3 pt-2">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveMainTab('betslip')}
                className={`pb-2.5 px-2 text-xs font-black uppercase tracking-wider relative transition-colors ${
                  activeMainTab === 'betslip'
                    ? 'text-white border-b-2 border-[#ffde00]'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <span>Betslip</span>
                {bets.length > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-[#ffde00] text-black font-black text-[10px] shadow-sm">
                    {bets.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveMainTab('mybets')}
                className={`pb-2.5 px-2 text-xs font-black uppercase tracking-wider relative transition-colors ${
                  activeMainTab === 'mybets'
                    ? 'text-white border-b-2 border-[#ffde00]'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <span>My bets</span>
                {myBets.length > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-[#202020] border border-[#2b2b2b] text-[#ffde00] font-black text-[10px]">
                    {myBets.length}
                  </span>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2 pb-2">
              {activeMainTab === 'betslip' && bets.length > 0 && (
                <button
                  type="button"
                  onClick={onClearAllBets}
                  className="text-[11px] text-slate-300 hover:text-rose-400 flex items-center gap-1 transition-colors px-1"
                  title="Clear all bets"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Delete inactive</span>
                </button>
              )}
              <button
                type="button"
                onClick={onCloseMobile}
                className="lg:hidden p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* TAB 1: BETSLIP */}
          {activeMainTab === 'betslip' && (
            <>
              {/* If we have bets, show Single/Parlay/System switcher */}
              {bets.length > 0 && (
                <div className="grid grid-cols-3 border-b border-amber-500/20 bg-black/40 backdrop-blur-[1px] text-xs font-bold text-slate-300">
                  <button
                    type="button"
                    onClick={() => setBetMode('single')}
                    className={`py-2 text-center transition-colors relative ${
                      betMode === 'single'
                        ? 'text-[#ffde00] bg-black/40 font-black'
                        : 'hover:text-white'
                    }`}
                  >
                    Single bet
                    {betMode === 'single' && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#ffde00]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBetMode('parlay')}
                    className={`py-2 text-center transition-colors relative ${
                      betMode === 'parlay'
                        ? 'text-[#ffde00] bg-black/40 font-black'
                        : 'hover:text-white'
                    }`}
                  >
                    Parlay
                    {betMode === 'parlay' && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#ffde00]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBetMode('system')}
                    className={`py-2 text-center transition-colors relative ${
                      betMode === 'system'
                        ? 'text-[#ffde00] bg-black/40 font-black'
                        : 'hover:text-white'
                    }`}
                  >
                    System
                    {betMode === 'system' && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#ffde00]" />
                    )}
                  </button>
                </div>
              )}

              {/* Success Alert if Bet Placed */}
              {successMessage && (
                <div className="m-3 p-2.5 rounded-lg bg-emerald-500/25 border border-emerald-500/60 text-emerald-300 text-xs flex items-center gap-2 backdrop-blur-sm animate-bounce shadow-md">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              {/* Bets List or Empty State */}
              <div className="p-3 space-y-2.5">
                {bets.length === 0 ? (
                  <div className="py-24 px-4 flex flex-col items-center justify-center text-center select-none">
                    {/* Outlined Ticket icon from screenshots */}
                    <div className="w-14 h-14 rounded-xl border border-neutral-700 bg-neutral-900/60 flex items-center justify-center mb-4 text-neutral-400 shadow-inner">
                      <Ticket className="w-8 h-8 stroke-[1.5]" />
                    </div>
                    <p className="text-sm font-bold text-white mb-1">
                      Your betslip is empty
                    </p>
                    <p className="text-xs text-neutral-400 max-w-[210px] leading-relaxed">
                      Click on odds to add a bet to the betslip
                    </p>
                  </div>
                ) : (
                  bets.map((bet) => (
                    <div
                      key={bet.id}
                      className="bg-[#181818] border border-[#2b2b2b] rounded-xl p-3 relative group hover:border-[#ffde00] transition-all shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
                    >
                      {/* Delete button */}
                      <button
                        type="button"
                        onClick={() => onRemoveBet(bet.id)}
                        className="absolute top-2.5 right-2.5 text-slate-400 hover:text-rose-400 p-0.5 transition-colors cursor-pointer"
                        title="Remove bet"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>

                      {/* Match Tournament / Date */}
                      <div className="text-[10px] text-slate-400 pr-5 truncate font-medium">
                        {bet.eventDate || 'Live In-Play'} • {bet.tournament || 'Youth teams. ACC U-19'}
                      </div>

                      {/* Winner / Market selection */}
                      <div className="mt-1.5 flex items-center justify-between">
                        <div className="pr-2 min-w-0">
                          <span className="text-[10px] text-slate-400 block font-medium">
                            Winner:
                          </span>
                          <span className="text-xs font-bold text-white block truncate">
                            {bet.selection || 'Pakistan U-19'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 bg-[#121212] px-2 py-0.5 rounded border border-[#2b2b2b] shrink-0">
                          <span className="text-xs font-mono font-bold text-[#ffde00]">
                            {bet.odds || '1.61'}
                          </span>
                          {bet.suspended && (
                            <Lock className="w-2.5 h-2.5 text-amber-400" />
                          )}
                        </div>
                      </div>

                      {/* Suspension / Live Notice */}
                      {bet.suspended ? (
                        <div className="mt-2 flex items-start gap-1.5 p-1.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] text-amber-200">
                          <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
                          <span>The event has been finished or suspended</span>
                        </div>
                      ) : (
                        <div className="mt-2 flex items-center gap-1.5 text-[10px] text-emerald-400 font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span>Live In-Play • Odds Active</span>
                        </div>
                      )}
                    </div>
                  ))
                )}

                {/* Win Bonus Activation Callout when selections present */}
                {bets.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-gradient-to-r from-purple-950/80 to-purple-900/60 border border-purple-500/50 backdrop-blur-[2px] flex items-center justify-between text-xs text-purple-200 shadow-sm">
                    <div className="flex items-center gap-2">
                      <Gift className="w-4 h-4 text-purple-400 shrink-0" />
                      <span className="text-[11px] leading-tight font-medium">
                        Add 3 outcomes to activate <strong>Win Bonus</strong>
                      </span>
                    </div>
                    <Info className="w-3.5 h-3.5 text-purple-400 shrink-0 cursor-pointer" />
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 2: MY BETS */}
          {activeMainTab === 'mybets' && (
            <div className="p-3 space-y-2.5">
              {myBets.length === 0 ? (
                <div className="py-24 px-4 flex flex-col items-center justify-center text-center select-none">
                  <div className="w-14 h-14 rounded-xl border border-neutral-700 bg-neutral-900/60 flex items-center justify-center mb-4 text-neutral-400 shadow-inner">
                    <Receipt className="w-8 h-8 stroke-[1.5]" />
                  </div>
                  <p className="text-sm font-bold text-white mb-1">
                    No placed bets yet
                  </p>
                  <p className="text-xs text-neutral-400 max-w-[210px] leading-relaxed">
                    Place a bet on any Cricket match to track your active stakes and payouts here
                  </p>
                </div>
              ) : (
                myBets.map((mb) => (
                  <div
                    key={mb.id}
                    className="bg-[#181818] border border-[#262626] hover:border-[#ffde00]/50 rounded-xl p-3 shadow-md space-y-2 transition-all"
                  >
                    <div className="flex items-center justify-between text-[11px] text-neutral-400">
                      <span className="truncate pr-2 font-medium">{mb.tournament}</span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[10px] uppercase shrink-0 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {mb.status || 'Active'}
                      </span>
                    </div>

                    <div className="text-xs font-bold text-white leading-snug">
                      {mb.selection}
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1.5 border-t border-[#242424]">
                      <div className="text-neutral-400 text-[11px]">
                        Stake: <span className="font-mono font-bold text-white">₹{mb.stake}</span>
                      </div>
                      <div className="text-neutral-400 text-[11px]">
                        Odds: <span className="font-mono font-bold text-[#ffde00]">{mb.odds}</span>
                      </div>
                      <div className="text-neutral-400 text-[11px]">
                        Return: <span className="font-mono font-bold text-emerald-400">₹{mb.potentialWin}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Stake & Action Footer (Only shown when on Betslip tab and bets exist) */}
        {activeMainTab === 'betslip' && bets.length > 0 && (
          <div className="p-3 border-t border-[#242424] bg-[#141414] backdrop-blur-md space-y-3">
            {/* Stake Preset Chips */}
            <div className="grid grid-cols-4 gap-1.5">
              {STAKE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleQuickStake(preset)}
                  className={`py-1.5 rounded text-xs font-bold transition-all cursor-pointer ${
                    betAmount === preset
                      ? 'bg-[#ffde00] text-black shadow-sm font-black'
                      : 'bg-[#202020] hover:bg-[#282828] text-slate-200 border border-[#2b2b2b] hover:border-[#ffde00]'
                  }`}
                >
                  {preset}
                </button>
              ))}
              <button
                type="button"
                onClick={handleAllIn}
                className="py-1.5 rounded text-xs font-bold bg-[#202020] hover:bg-[#282828] text-slate-200 border border-[#2b2b2b] hover:border-[#ffde00] transition-all cursor-pointer"
              >
                All in
              </button>
            </div>

            {/* Bet Amount Input */}
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                <span>Bet amount</span>
                <span className="font-mono text-slate-400">INR</span>
              </div>
              <div className="relative">
                <input
                  type="number"
                  value={betAmount}
                  onChange={(e) =>
                    setBetAmount(Math.max(10, parseFloat(e.target.value) || 0))
                  }
                  className="w-full bg-[#181818] border border-[#2b2b2b] focus:border-[#ffde00] rounded-lg px-3 py-2 text-sm font-mono font-bold text-white focus:outline-none"
                />
                <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">
                  INR
                </span>
              </div>
            </div>

            {/* Potential Return Summary */}
            <div className="flex items-center justify-between text-xs py-0.5">
              <span className="text-slate-300 font-medium">Possible Payout:</span>
              <span className="text-sm font-mono font-black text-[#ffde00]">
                ₹{potentialWin} INR
              </span>
            </div>

            {/* Main Action Button */}
            {isLoggedIn ? (
              <button
                type="button"
                onClick={handleExecuteBet}
                disabled={bets.length === 0}
                className="w-full py-3 rounded-lg bg-[#ffde00] hover:bg-[#ffe733] text-black font-black uppercase text-xs tracking-wider shadow-lg shadow-[#ffde00]/25 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Place Bet ({betAmount} INR)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="w-full py-3 rounded-lg bg-[#ffde00] hover:bg-[#ffe733] text-black font-black uppercase text-xs tracking-wider shadow-lg shadow-[#ffde00]/25 transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>LOG IN TO PLACE BET</span>
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
