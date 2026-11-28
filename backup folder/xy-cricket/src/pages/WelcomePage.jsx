import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Trophy,
  Coins,
  Sparkles,
  Zap,
  ArrowRight,
  Flame,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
  Percent,
  CheckCircle2
} from 'lucide-react';
import CasinoPreloader from '../components/betting/CasinoPreloader';
import PokerChipSvg from '../components/betting/PokerChipSvg';
import GoldCoinSvg from '../components/betting/GoldCoinSvg';

export default function WelcomePage() {
  const [showPreloader, setShowPreloader] = useState(false);

  return (
    <div className="min-h-screen bg-[#0d041a] text-white selection:bg-yellow-500 selection:text-black">
      {/* Optional Replay Preloader */}
      {showPreloader && (
        <CasinoPreloader onComplete={() => setShowPreloader(false)} />
      )}

      {/* 1. Hero Casino Welcome Section */}
      <section className="relative overflow-hidden pt-12 pb-16 border-b border-purple-900/50 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/40 via-[#0d041a] to-[#07010e]">
        {/* Ambient Gold & Purple Glow Orbs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />

        {/* Decorative Floating Coins & Chips in Background */}
        <div className="hidden lg:block absolute top-12 left-12 animate-coin-flip opacity-80 pointer-events-none">
          <GoldCoinSvg size={64} symbol="₹" />
        </div>
        <div className="hidden lg:block absolute top-16 right-16 animate-chip-float opacity-80 pointer-events-none">
          <PokerChipSvg color="red" size={68} />
        </div>
        <div className="hidden lg:block absolute bottom-12 right-24 animate-coin-flip opacity-70 pointer-events-none" style={{ animationDelay: '1.2s' }}>
          <GoldCoinSvg size={54} symbol="$" />
        </div>
        <div className="hidden lg:block absolute bottom-8 left-20 animate-chip-float opacity-70 pointer-events-none" style={{ animationDelay: '1.8s' }}>
          <PokerChipSvg color="purple" size={60} />
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          {/* Top Lucky Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-yellow-500/20 via-red-500/20 to-purple-500/20 border border-yellow-400/40 text-yellow-300 text-xs font-black uppercase tracking-widest mb-6 shadow-lg shadow-yellow-500/10">
            <Sparkles className="w-4 h-4 text-yellow-400 animate-spin" />
            <span>TEST UR LUCK • CASINO &amp; CRICKET BETTING</span>
            <Sparkles className="w-4 h-4 text-yellow-400 animate-spin" />
          </div>

          {/* Golden 3D Main Headline */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black uppercase tracking-tight casino-3d-gold py-2 leading-none">
            WELCOME
          </h1>

          <div className="inline-block mt-3 mb-6">
            <div className="casino-ribbon-red px-8 sm:px-12 py-2 sm:py-2.5 rounded-full border border-yellow-400/80 shadow-2xl">
              <span className="text-xl sm:text-2xl md:text-3xl font-black tracking-widest text-white uppercase flex items-center gap-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                🎰 TEST UR LUCK ARENA 🎰
              </span>
            </div>
          </div>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-purple-200/80 leading-relaxed font-medium">
            Welcome to the ultimate high-voltage cricket betting &amp; casino platform. 
            Real-time odds synced directly with live match action, virtual credits demo wallet, and thrilling casino jackpots!
          </p>

          {/* Interactive CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => setShowPreloader(true)}
              className="px-6 py-3 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-yellow-400 hover:to-amber-300 text-slate-950 font-black text-sm tracking-wider uppercase shadow-xl shadow-yellow-500/25 flex items-center gap-2 transform active:scale-95 transition-all group"
            >
              <RotateCcw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
              <span>Replay Fireworks &amp; Intro</span>
            </button>

            <Link
              to="/live"
              className="px-6 py-3 rounded-full bg-purple-950/80 hover:bg-purple-900 text-yellow-300 border border-yellow-500/40 font-bold text-sm tracking-wider uppercase backdrop-blur-md flex items-center gap-2 transition-all active:scale-95"
            >
              <span>View Live Cricket Matches</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Next Stage Ready Banner */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-20">
        <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-purple-950 border-2 border-yellow-500/40 rounded-2xl p-5 sm:p-6 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-yellow-500 to-amber-300 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-yellow-500/30 shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                  Phase 2 • Stage 1 Deployed
                </span>
                <span className="text-xs text-yellow-400 font-bold">Ready for Next Stage</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white mt-1">
                Betting Arena Welcome Page Initialized
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                The 5-second firecracker preloader and ringing bell button are live. Ready to implement the betting markets, demo wallet, and odds!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 text-xs font-bold font-mono">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              STATUS: READY FOR STAGE 2
            </span>
          </div>
        </div>
      </section>

      {/* 3. Upcoming Betting Features Preview (Stage 2 Blueprint) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center mb-10">
          <span className="text-xs font-black uppercase tracking-widest text-yellow-400">
            NEXT STAGE DEVELOPMENT
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">
            Features Rolling Out in Stage 2
          </h2>
          <p className="text-xs sm:text-sm text-purple-300/70 mt-1 max-w-xl mx-auto">
            These features will be wired into this Welcome arena in our upcoming development step:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Feature 1 */}
          <div className="bg-[#150729] border border-purple-800/60 hover:border-yellow-500/50 rounded-xl p-5 transition-all group hover:-translate-y-1">
            <div className="w-10 h-10 rounded-lg bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center text-yellow-400 mb-4 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="font-black text-white text-base">Match Winner Odds</h3>
            <p className="text-xs text-purple-200/70 mt-2 leading-relaxed">
              Live dynamic 1X2 odds calculated automatically from CREX live runs, wickets, and run rates with real-time updates.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-[#150729] border border-purple-800/60 hover:border-yellow-500/50 rounded-xl p-5 transition-all group hover:-translate-y-1">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
              <Coins className="w-5 h-5" />
            </div>
            <h3 className="font-black text-white text-base">₹10,000 Demo Wallet</h3>
            <p className="text-xs text-purple-200/70 mt-2 leading-relaxed">
              Play risk-free with ₹10,000 instant virtual credits and a one-click refill button whenever you need more coins.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-[#150729] border border-purple-800/60 hover:border-yellow-500/50 rounded-xl p-5 transition-all group hover:-translate-y-1">
            <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 mb-4 group-hover:scale-110 transition-transform">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-black text-white text-base">Floating Bet Slip Drawer</h3>
            <p className="text-xs text-purple-200/70 mt-2 leading-relaxed">
              Click any odds to instantly open the slide-out bet drawer, adjust stakes with quick chips, and view potential payouts.
            </p>
          </div>

          {/* Feature 4 */}
          <div className="bg-[#150729] border border-purple-800/60 hover:border-yellow-500/50 rounded-xl p-5 transition-all group hover:-translate-y-1">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4 group-hover:scale-110 transition-transform">
              <Percent className="w-5 h-5" />
            </div>
            <h3 className="font-black text-white text-base">Instant Cash Out</h3>
            <p className="text-xs text-purple-200/70 mt-2 leading-relaxed">
              Lock in your profits or cut losses mid-match with live fair-value cashouts updating ball-by-ball.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
