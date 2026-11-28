import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import RouletteGameView from './casino/RouletteGameView';
import AndarBaharGameView from './casino/AndarBaharGameView';
import ParimatchHeader from '../components/welcome/ParimatchHeader';
import AuthModal from '../components/welcome/AuthModal';
import {
  ChevronLeft,
  Star,
  Play,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  Zap,
  Info,
  Trophy,
  Ticket,
  Lock,
  ExternalLink,
  Smartphone,
  CreditCard,
  Building,
  CheckCircle2
} from 'lucide-react';
import { casinoAudio } from '../utils/casinoAudio';

const GAMES_CATALOG = {
  'lightning-roulette': {
    id: 'lightning-roulette',
    title: 'XXXtreme Lightning Roulette',
    category: 'Live Casino • Evolution',
    provider: 'Evolution Gaming',
    image: '/images/casino/lightning-roulette.webp',
    rtp: '97.30%',
    minBet: '₹20',
    maxBet: '₹10,000,000',
    description:
      'XXXtreme Lightning Roulette takes high-voltage live gaming to dramatic new heights. In every round, Lightning and Double Strikes strike between 1 and 10 lucky numbers, elevating straight-up payout multipliers up to an astonishing 2,000x! Streamed in 60 FPS full HD with live dealer ambiance, authentic European wheel physics, and interactive racetrack call bets.',
    highlights: [
      'Multipliers up to 2,000x on Straight-Up numbers',
      'Full HD 60 FPS live dealer video stream with 3D table toggle',
      'European Single Zero (2.70% house edge)',
      'European Racetrack call bets (Voisins, Tiers, Orphelins, Zero)'
    ]
  },
  roulette: {
    id: 'roulette',
    title: 'European Roulette',
    category: 'Live Casino • Evolution',
    provider: 'Evolution Gaming',
    image: '/images/casino/roulette-square.webp',
    rtp: '97.30%',
    minBet: '₹20',
    maxBet: '₹10,000,000',
    description:
      'The classic VIP European Roulette experience. Place inside and outside bets on the sleek felt board, call special French racetrack bets, and follow the ball drop on a realistic 3D wheel with real-time room player statistics and hot/cold number tracking.',
    highlights: [
      'Standard European single-zero layout',
      'Complete French racetrack call bet oval',
      'Real-time hot & cold number distribution donut',
      'Zero-latency procedural sound and haptic effects'
    ]
  },
  'european-roulette': {
    id: 'european-roulette',
    title: 'European Roulette',
    category: 'Live Casino • Evolution',
    provider: 'Evolution Gaming',
    image: '/images/casino/roulette-square.webp',
    rtp: '97.30%',
    minBet: '₹20',
    maxBet: '₹10,000,000',
    description:
      'The classic VIP European Roulette experience. Place inside and outside bets on the sleek felt board, call special French racetrack bets, and follow the ball drop on a realistic 3D wheel with real-time room player statistics and hot/cold number tracking.',
    highlights: [
      'Standard European single-zero layout',
      'Complete French racetrack call bet oval',
      'Real-time hot & cold number distribution donut',
      'Zero-latency procedural sound and haptic effects'
    ]
  },
  'cricket-roulette': {
    id: 'cricket-roulette',
    title: 'Cricket Roulette Live',
    category: 'Live Casino • XY BET',
    provider: 'XY BET Exclusive',
    image: '/images/casino/lightning-roulette.webp',
    rtp: '97.30%',
    minBet: '₹20',
    maxBet: '₹10,000,000',
    description:
      'The thrilling intersection of Cricket excitement and European Roulette. Place your stakes with cricket-themed lucky numbers, live dealer gameplay, and lightning payouts.',
    highlights: [
      'Cricket lucky strikes on straight-up bets',
      '60 FPS high-definition streaming',
      'Instant payout settlements',
      'Integrated live match telemetry'
    ]
  },
  'andar-bahar': {
    id: 'andar-bahar',
    title: 'Andar Bahar',
    category: 'Card games • Ezugi',
    provider: 'Ezugi Live',
    image: '/images/casino/andar-bahar.webp',
    rtp: '97.85%',
    minBet: '₹100',
    maxBet: '₹50,000',
    description:
      'India’s most celebrated card game brought to life on an authentic 3D felt dealer table. The dealer cuts an opening Joker card into the central stand; players predict whether the matching rank lands on Andar (Inside) or Bahar (Outside). Includes real-time negative hypergeometric probability calculations, streak tracking, and certified 50/50 fair odds.',
    highlights: [
      'Live 3D felt dealer table with Three.js rendering',
      'Opening Joker card stand with rapid-fire dealing',
      'Recent results card ribbon with suit & rank history',
      'Integrated Probability Lab with exact mathematical edge'
    ]
  },
  'royal-andar-bahar': {
    id: 'royal-andar-bahar',
    title: 'Royal Andar Bahar',
    category: 'Card games • Ezugi',
    provider: 'Ezugi Live',
    image: '/images/casino/andar-bahar.webp',
    rtp: '97.85%',
    minBet: '₹100',
    maxBet: '₹50,000',
    description:
      'India’s most celebrated card game brought to life on an authentic 3D felt dealer table. The dealer cuts an opening Joker card into the central stand; players predict whether the matching rank lands on Andar (Inside) or Bahar (Outside). Includes real-time negative hypergeometric probability calculations, streak tracking, and certified 50/50 fair odds.',
    highlights: [
      'Live 3D felt dealer table with Three.js rendering',
      'Opening Joker card stand with rapid-fire dealing',
      'Recent results card ribbon with suit & rank history',
      'Integrated Probability Lab with exact mathematical edge'
    ]
  },
  'andar-bahar-pro': {
    id: 'andar-bahar-pro',
    title: 'Andar Bahar Pro',
    category: 'Card games • Ezugi',
    provider: 'Ezugi Live',
    image: '/images/casino/andar-bahar.webp',
    rtp: '97.85%',
    minBet: '₹100',
    maxBet: '₹50,000',
    description:
      'India’s most celebrated card game brought to life on an authentic 3D felt dealer table. The dealer cuts an opening Joker card into the central stand; players predict whether the matching rank lands on Andar (Inside) or Bahar (Outside). Includes real-time negative hypergeometric probability calculations, streak tracking, and certified 50/50 fair odds.',
    highlights: [
      'Live 3D felt dealer table with Three.js rendering',
      'Opening Joker card stand with rapid-fire dealing',
      'Recent results card ribbon with suit & rank history',
      'Integrated Probability Lab with exact mathematical edge'
    ]
  },
  jetx: {
    id: 'jetx',
    title: 'JetX',
    category: 'Instant games • SmartSoft',
    provider: 'SmartSoft Gaming',
    image: '/images/casino/jetx.webp',
    rtp: '97.00%',
    minBet: '₹10',
    maxBet: '₹10,000',
    description:
      'The iconic spaceship blastoff crash game from SmartSoft Gaming. Watch the jet soar through the atmosphere as the multiplier ticks upward—eject and cash out before it explodes!',
    highlights: [
      'Dynamic progressive multiplier curve',
      'Dual betting controls with auto-cashout',
      'Live community bets and multiplier history',
      'Certified provably fair algorithm'
    ]
  },
  aviator: {
    id: 'aviator',
    title: 'Aviator',
    category: 'Crash games • Spribe',
    provider: 'Spribe',
    image: '/images/casino/aviator.webp',
    rtp: '97.00%',
    minBet: '₹10',
    maxBet: '₹10,000',
    description:
      'The world-famous multiplayer crash game by Spribe. Place your stakes, watch the lucky red plane take off, and cash out before it flies away into the clouds.',
    highlights: [
      'Instant dual bet cashout controls',
      'Provably Fair cryptographic verification',
      'Live multiplayer chat and betting board',
      'Real-time flight curve animation'
    ]
  },
  'crystal-mines': {
    id: 'crystal-mines',
    title: 'Crystal Mines',
    category: 'Instant games • Galaxsys',
    provider: 'Galaxsys',
    image: '/images/casino/crystal-mines.webp',
    rtp: '97.20%',
    minBet: '₹20',
    maxBet: '₹10,000',
    description:
      'Step onto a glittering 5x5 minefield to unearth precious diamonds and amplify your payout with each step. Cash out anytime or risk it all for the top prize!',
    highlights: [
      'Customizable mine counts (1 to 24 mines)',
      'Escalating diamond multiplier spree',
      'Instant cashout on any revealed tile',
      'Certified RNG fairness'
    ]
  }
};

export default function GameWelcomePage() {
  const { gameId } = useParams();
  const navigate = useNavigate();

  // Active game metadata
  const game = GAMES_CATALOG[gameId] || {
    id: gameId || 'casino-game',
    title: gameId ? gameId.replace(/-/g, ' ').toUpperCase() : 'Live Casino Game',
    category: 'Live Casino • Evolution',
    provider: 'Evolution Gaming',
    image: '/images/casino/lightning-roulette.webp',
    rtp: '97.30%',
    minBet: '₹50',
    maxBet: '₹50,000',
    description:
      'Welcome to the premier live gaming suite. Enjoy certified fair odds, instant payouts, and crystal-clear streaming in an authentic casino atmosphere.',
    highlights: [
      'Certified Provably Fair RNG and live dealer feed',
      'Sub-second instant bet settlement and balance updates',
      'Zero-latency procedural sound effects',
      'Multiplayer live countdown and room presence'
    ]
  };

  // State: whether user is currently inside the interactive live game
  const [searchParams] = useSearchParams();
  const [isPlaying, setIsPlaying] = useState(searchParams.get('play') === 'true' || false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [betslipTab, setBetslipTab] = useState('betslip'); // 'betslip' | 'mybets'

  // Auth & Wallet State
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    try {
      return localStorage.getItem('playin_logged_in') === 'true';
    } catch {
      return false;
    }
  });
  const [walletBalance, setWalletBalance] = useState(() => {
    try {
      const saved = localStorage.getItem('playin_wallet_balance') || localStorage.getItem('playin_user_coins');
      return saved ? parseFloat(saved) : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    const handleBalance = (e) => {
      if (e && typeof e.detail === 'number') {
        setWalletBalance(e.detail);
      } else {
        const val = parseFloat(localStorage.getItem('playin_wallet_balance') || localStorage.getItem('playin_user_coins') || '0');
        setWalletBalance(val);
      }
    };
    const handleAuth = () => {
      setIsLoggedIn(localStorage.getItem('playin_logged_in') === 'true');
      const val = parseFloat(localStorage.getItem('playin_wallet_balance') || localStorage.getItem('playin_user_coins') || '0');
      setWalletBalance(val);
    };
    window.addEventListener('playin_balance_updated', handleBalance);
    window.addEventListener('playin_auth_changed', handleAuth);

    // Initial balance sync from MongoDB
    const initialName = localStorage.getItem('playin_user_name') || 'admin';
    fetch(`/api/casino/balance?userId=${encodeURIComponent(initialName)}`)
      .then(res => res.json())
      .then(data => {
        if (data && typeof data.coins === 'number') {
          setWalletBalance(data.coins);
          localStorage.setItem('playin_wallet_balance', String(data.coins));
          localStorage.setItem('playin_user_coins', String(data.coins));
          localStorage.setItem('roulette_balance', String(data.coins));
          localStorage.setItem('playin_coins', String(data.coins));
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener('playin_balance_updated', handleBalance);
      window.removeEventListener('playin_auth_changed', handleAuth);
    };
  }, []);

  // If user clicks "Play now" or "Demo mode", launch the interactive game
  const handleLaunchGame = (isDemo = false) => {
    casinoAudio.playCasinoFanfare();
    setIsPlaying(true);
  };

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-white flex flex-col font-sans selection:bg-yellow-400 selection:text-black">
      {/* 1. Global Parimatch / XY BET Top Navigation Bar */}
      <ParimatchHeader
        activeNavTab="live-casino"
        setActiveNavTab={() => navigate('/play')}
        onToggleSidebar={() => {}}
        onOpenLogin={() => { setAuthMode('login'); setAuthModalOpen(true); }}
        onOpenSignup={() => { setAuthMode('signup'); setAuthModalOpen(true); }}
        isLoggedIn={isLoggedIn}
        walletBalance={walletBalance}
        onOpenSearch={() => {}}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode={authMode}
        onLoginSuccess={() => {
          setIsLoggedIn(true);
          const val = parseFloat(localStorage.getItem('playin_wallet_balance') || '0');
          setWalletBalance(val);
        }}
      />

      {/* 2. Main Two-Column Viewport: Left Content + Right Betslip */}
      <div className="flex-1 w-full max-w-[1600px] mx-auto flex flex-col lg:flex-row">
        
        {/* LEFT COLUMN: Game Launch / In-Box Arena, Description & Footer (Takes ~78% width) */}
        <div className="flex-1 min-w-0 border-r border-[#242424] flex flex-col justify-between">
          <div>
            {/* Top Sub-Bar: Back Button + Game Title + Live Indicator + Favorite Star */}
            <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-[#242424] bg-[#141414]">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (isPlaying) {
                      setIsPlaying(false);
                    } else if (window.history.length > 1) {
                      navigate(-1);
                    } else {
                      navigate('/play');
                    }
                  }}
                  className="w-8 h-8 rounded-full bg-[#202020] hover:bg-[#282828] flex items-center justify-center text-neutral-300 hover:text-white transition-all active:scale-95 cursor-pointer border border-[#2b2b2b]"
                  title={isPlaying ? 'Return to Description' : 'Back to Lobby'}
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <h1 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-2.5">
                  <span>{game.title}</span>
                  {isPlaying && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-600/20 text-red-400 border border-red-500/30 uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                      Live Feed
                    </span>
                  )}
                </h1>
              </div>

              {/* Star Favorite Button */}
              <button
                type="button"
                onClick={() => setIsFavorite(!isFavorite)}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isFavorite ? 'text-amber-400' : 'text-neutral-500 hover:text-neutral-300'
                }`}
                title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              >
                <Star className={`w-5 h-5 ${isFavorite ? 'fill-amber-400' : ''}`} />
              </button>
            </div>

            {/* CONDITIONAL RENDER: EMBEDDED 16:9 GAME BOX IF PLAYING, ELSE DESCRIPTION BANNER */}
            {isPlaying ? (
              <div className="w-full p-2 sm:p-4 bg-[#0a0a0a]">
                <div className="w-full aspect-[16/9] min-h-[480px] max-h-[660px] 2xl:max-h-[720px] bg-black sm:rounded-xl overflow-hidden border border-[#262626] relative shadow-2xl">
                  {gameId === 'lightning-roulette' ||
                  gameId === 'roulette' ||
                  gameId === 'cricket-roulette' ||
                  gameId === 'european-roulette' ? (
                    <RouletteGameView onQuit={() => setIsPlaying(false)} />
                  ) : gameId === 'andar-bahar' ||
                    gameId === 'royal-andar-bahar' ||
                    gameId === 'andar-bahar-pro' ? (
                    <AndarBaharGameView onQuit={() => setIsPlaying(false)} />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#0d0d0d]">
                      <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-amber-500/50 shadow-2xl mb-4">
                        <img src={game.image} alt={game.title} className="w-full h-full object-cover" />
                      </div>
                      <h2 className="text-xl font-black text-white mb-2">{game.title} Arena</h2>
                      <p className="text-xs text-neutral-400 max-w-md mb-4">{game.description}</p>
                      <button
                        onClick={() => setIsPlaying(false)}
                        className="px-5 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase tracking-wider transition-all shadow-lg active:scale-95 cursor-pointer"
                      >
                        Return to Description
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* HERO GAME BANNER (Black with Golden Yellow Wave Background matching reference) */}
                <div className="relative w-full h-[210px] sm:h-[240px] overflow-hidden bg-gradient-to-r from-black via-[#141204] to-black border-b border-[#252733] flex items-center px-6 sm:px-10">
                  
                  {/* Dynamic Yellow / Gold Ambient Wave Graphic in Background */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none opacity-40 select-none overflow-hidden"
                  >
                    <div className="absolute -right-10 -top-20 w-[450px] h-[350px] bg-gradient-to-bl from-yellow-500/30 via-amber-400/10 to-transparent blur-3xl transform rotate-12" />
                    <div className="absolute left-1/3 top-0 w-[500px] h-[250px] bg-gradient-to-r from-yellow-400/20 via-amber-500/15 to-transparent blur-2xl" />
                    {/* Large Subtle Watermark in background */}
                    <div className="absolute right-12 top-1/2 -translate-y-1/2 text-8xl sm:text-9xl font-black text-white/[0.03] select-none tracking-tighter uppercase">
                      {game.id.split('-')[0]}
                    </div>
                  </div>

                  {/* Banner Content Container */}
                  <div className="relative z-10 flex items-center gap-5 sm:gap-6">
                    {/* Square Game Cover Artwork */}
                    <div className="w-[105px] h-[105px] sm:w-[130px] sm:h-[130px] rounded-2xl overflow-hidden bg-[#161822] border-2 border-amber-500/40 shadow-[0_0_25px_rgba(245,158,11,0.25)] shrink-0">
                      <img
                        src={game.image}
                        alt={game.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Game Title & Category details */}
                    <div className="flex flex-col justify-center">
                      <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight leading-tight drop-shadow-md">
                        {game.title}
                      </h2>
                      <p className="text-xs sm:text-sm font-semibold text-neutral-400 mt-1">
                        {game.category}
                      </p>

                      {/* Highlights pills */}
                      <div className="flex flex-wrap items-center gap-2 mt-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 font-bold text-[10px] uppercase tracking-wider">
                          RTP {game.rtp}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-neutral-800/80 border border-neutral-700 text-neutral-300 font-bold text-[10px] uppercase tracking-wider">
                          Min {game.minBet}
                        </span>
                        <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-neutral-800/80 border border-neutral-700 text-neutral-300 font-bold text-[10px] uppercase tracking-wider">
                          Max {game.maxBet}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ACTION BUTTONS: Bright Yellow "▶ Play" + Dark "Demo mode" (Split 50/50 exactly as in screenshot) */}
                <div className="w-full grid grid-cols-2 bg-[#141414] border-b border-[#242424]">
                  {/* Play Now Button (Bright Yellow) */}
                  <button
                    type="button"
                    onClick={() => handleLaunchGame(false)}
                    className="flex items-center justify-center gap-2 py-4 px-6 bg-[#ffde00] hover:bg-[#ebd000] active:scale-[0.99] text-black font-black text-base sm:text-lg tracking-wide transition-all shadow-md cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-black stroke-black" />
                    <span>Play</span>
                  </button>

                  {/* Demo Mode Button (Dark Charcoal) */}
                  <button
                    type="button"
                    onClick={() => handleLaunchGame(true)}
                    className="flex items-center justify-center gap-2 py-4 px-6 bg-[#202020] hover:bg-[#282828] active:scale-[0.99] text-white font-bold text-sm sm:text-base tracking-wide transition-all cursor-pointer border-l border-[#242424]"
                  >
                    <span>Demo mode</span>
                  </button>
                </div>

                {/* GAME DESCRIPTION & SPECIFICATIONS SECTION */}
                <div className="p-6 sm:p-8 space-y-6 max-w-4xl">
                  <div>
                    <h3 className="text-base font-black text-white uppercase tracking-wider mb-2 flex items-center gap-2">
                      <Info className="w-4 h-4 text-amber-400" />
                      <span>About {game.title}</span>
                    </h3>
                    <p className="text-sm text-neutral-300 leading-relaxed font-normal">
                      {game.description}
                    </p>
                  </div>

                  {/* Key Highlights bullet grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {game.highlights.map((h, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2.5 p-3 rounded-xl bg-[#161616] border border-[#262626]"
                      >
                        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                        <span className="text-xs text-neutral-200 font-medium">{h}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* 3. PARIMATCH FOOTER SECTION (Matching the reference screenshot) */}
          <footer className="w-full bg-[#111111] border-t border-[#242424] mt-12 px-6 sm:px-10 py-8 text-neutral-400 text-xs">
            {/* Links Columns (Parimatch, Help, Info) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 pb-8 border-b border-[#242424]">
              {/* Column 1: Parimatch */}
              <div className="space-y-2.5">
                <h4 className="text-white font-black text-sm tracking-wide">Parimatch</h4>
                <ul className="space-y-2 text-[11px] text-neutral-400">
                  <li><Link to="/play" className="hover:text-white transition-colors">Terms and Conditions</Link></li>
                  <li><Link to="/play" className="hover:text-white transition-colors">AML/KYC Policy</Link></li>
                  <li><Link to="/play" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                  <li><Link to="/play" className="hover:text-white transition-colors">For partners</Link></li>
                </ul>
              </div>

              {/* Column 2: Help */}
              <div className="space-y-2.5">
                <h4 className="text-white font-black text-sm tracking-wide">Help</h4>
                <ul className="space-y-2 text-[11px] text-neutral-400">
                  <li><Link to="/play" className="hover:text-white transition-colors">Betting Rules</Link></li>
                  <li><Link to="/play" className="hover:text-white transition-colors">Multiwallet</Link></li>
                  <li><Link to="/play" className="hover:text-white transition-colors">Withdrawal</Link></li>
                  <li><Link to="/play" className="hover:text-white transition-colors">Deposit</Link></li>
                  <li><Link to="/play" className="hover:text-white transition-colors">Support</Link></li>
                </ul>
              </div>

              {/* Column 3: Info */}
              <div className="space-y-2.5 col-span-2 sm:col-span-1">
                <h4 className="text-white font-black text-sm tracking-wide">Info</h4>
                <ul className="space-y-2 text-[11px] text-neutral-400">
                  <li><Link to="/play" className="hover:text-white transition-colors">Responsible Gambling</Link></li>
                  <li><Link to="/play" className="hover:text-white transition-colors">Self-exclusion</Link></li>
                </ul>
              </div>
            </div>

            {/* Available Payment Methods */}
            <div className="py-6 border-b border-[#242424]">
              <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block mb-3">
                Available payment methods
              </span>
              <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-bold">
                {['UPI', 'Net Banking', 'Axis Bank', 'SBI', 'ICICI', 'Crypto', 'VISA', 'Mastercard', 'RuPay', 'Paytm', 'PhonePe', 'Cred', 'Yes Bank', 'GPay'].map((pm) => (
                  <span
                    key={pm}
                    className="px-2.5 py-1 rounded bg-[#1a1a1a] border border-[#2b2b2b] text-neutral-300"
                  >
                    {pm}
                  </span>
                ))}
              </div>
            </div>

            {/* Social Networks & Licenses */}
            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block mb-2">
                  Social networks
                </span>
                <div className="flex items-center gap-3 text-sm">
                  <span className="w-8 h-8 rounded-full bg-[#1c1c1c] border border-[#2b2b2b] flex items-center justify-center hover:text-white cursor-pointer transition-colors">💬</span>
                  <span className="w-8 h-8 rounded-full bg-[#1c1c1c] border border-[#2b2b2b] flex items-center justify-center hover:text-white cursor-pointer transition-colors font-bold">𝕏</span>
                  <span className="w-8 h-8 rounded-full bg-[#1c1c1c] border border-[#2b2b2b] flex items-center justify-center hover:text-white cursor-pointer transition-colors">📸</span>
                  <span className="w-8 h-8 rounded-full bg-[#1c1c1c] border border-[#2b2b2b] flex items-center justify-center hover:text-white cursor-pointer transition-colors">✈️</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">Licenses:</span>
                <span className="w-7 h-7 rounded-full bg-red-600/20 border border-red-500/50 text-red-400 font-black text-xs flex items-center justify-center shadow-sm">
                  18+
                </span>
                <span className="w-7 h-7 rounded-full bg-neutral-800 border border-neutral-700 text-neutral-300 font-bold text-xs flex items-center justify-center">
                  🛑
                </span>
              </div>
            </div>
          </footer>
        </div>

        {/* RIGHT COLUMN: BETSLIP PANEL (Matching the reference screenshot) */}
        <aside className="hidden lg:block w-[320px] xl:w-[360px] bg-[#121212] shrink-0">
          <div className="sticky top-16 h-[calc(100vh-64px)] flex flex-col justify-between border-l border-[#242424]">
            <div>
              {/* Betslip / My bets Tabs */}
              <div className="grid grid-cols-2 border-b border-[#242424] bg-[#161616] text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setBetslipTab('betslip')}
                  className={`py-3 text-center transition-colors relative cursor-pointer ${
                    betslipTab === 'betslip'
                      ? 'text-white bg-[#141414] font-black'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <span>Betslip</span>
                  {betslipTab === 'betslip' && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#ffde00]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setBetslipTab('mybets')}
                  className={`py-3 text-center transition-colors relative cursor-pointer ${
                    betslipTab === 'mybets'
                      ? 'text-white bg-[#141414] font-black'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <span>My bets</span>
                  {betslipTab === 'mybets' && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#ffde00]" />
                  )}
                </button>
              </div>

              {/* Betslip Content: Empty State matching screenshot */}
              <div className="p-8 flex flex-col items-center justify-center text-center mt-12">
                {/* Rounded Ticket Icon */}
                <div className="w-14 h-14 rounded-2xl bg-[#181818] border border-[#2b2b2b] flex items-center justify-center text-neutral-500 mb-4 shadow-inner">
                  <Ticket className="w-7 h-7 text-neutral-400" />
                </div>
                <h4 className="text-sm font-bold text-white mb-1">
                  Your betslip is empty
                </h4>
                <p className="text-xs text-neutral-400 max-w-[210px] leading-relaxed">
                  Click on odds to add a bet to the betslip
                </p>
              </div>
            </div>

            {/* Bottom Quick Return Button */}
            <div className="p-4 border-t border-[#1a1c23] bg-[#090a0f]">
              <button
                type="button"
                onClick={() => navigate('/play')}
                className="w-full py-2.5 rounded-xl bg-[#151722] hover:bg-[#1e202e] border border-neutral-800 text-neutral-300 hover:text-white text-xs font-bold transition-all text-center"
              >
                Return to Cricket & Live Events
              </button>
            </div>
          </div>
        </aside>

      </div>
    </div>
  );
}
