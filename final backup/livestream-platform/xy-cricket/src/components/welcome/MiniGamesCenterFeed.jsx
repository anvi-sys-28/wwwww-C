import React, { useState, useEffect } from 'react';
import {
  Search,
  ArrowLeft,
  Sparkles,
  Play,
  Flame,
  Gamepad2,
  TrendingUp,
  Radio,
  Trophy
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { casinoAudio } from '../../utils/casinoAudio';

export default function MiniGamesCenterFeed({ onOpenAviator, initialCategory = 'all' }) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  // Complete catalog of 18 original games with custom WebP artwork
  const ALL_GAMES = [
    // Crash & Mines
    {
      id: 'aviator',
      title: 'Aviator Crash',
      category: 'crash',
      provider: 'Spribe',
      tag: '100X CRASH',
      tagColor: 'bg-rose-600',
      image: '/images/casino/aviator.webp',
      interactive: true
    },
    {
      id: 'jetx',
      title: 'JetX Crash',
      category: 'crash',
      provider: 'SmartSoft',
      tag: '1000X',
      tagColor: 'bg-amber-600',
      image: '/images/casino/jetx.webp',
      interactive: true
    },
    {
      id: 'crystal-mines',
      title: 'Crystal Mines',
      category: 'crash',
      provider: 'Galaxsys',
      tag: '99% RTP',
      tagColor: 'bg-cyan-600',
      image: '/images/casino/crystal-mines.webp',
      route: '/play/game/mines'
    },
    {
      id: 'mines-crash',
      title: 'Mines Crash',
      category: 'crash',
      provider: 'Spribe',
      tag: 'INSTANT',
      tagColor: 'bg-emerald-600',
      image: '/images/casino/mines-crash.webp',
      route: '/play/game/mines'
    },
    {
      id: 'plinko',
      title: 'Plinko Rush',
      category: 'crash',
      provider: 'XY Games',
      tag: '1000X MULTI',
      tagColor: 'bg-indigo-600',
      image: '/images/casino/plinko.webp',
      route: '/play/game/mines'
    },

    // Live Casino Game Shows
    {
      id: 'ice-fishing',
      title: 'Ice Fishing',
      category: 'live-casino',
      provider: 'Evolution',
      tag: '5000X WHEEL',
      tagColor: 'bg-blue-600',
      image: '/images/casino/ice-fishing.webp',
      route: '/play/game/ice-fishing'
    },
    {
      id: 'adventures-wonderland',
      title: 'Wonderland Live',
      category: 'live-casino',
      provider: 'Playtech',
      tag: 'BONUS WHEEL',
      tagColor: 'bg-purple-600',
      image: '/images/casino/adventures-wonderland.webp',
      route: '/play/game/adventures-wonderland'
    },
    {
      id: 'money-time',
      title: 'Money Time',
      category: 'live-casino',
      provider: 'Pragmatic Play',
      tag: '500X SHOW',
      tagColor: 'bg-emerald-600',
      image: '/images/casino/money-time.webp',
      route: '/play/game/money-time'
    },
    {
      id: 'lightning-roulette',
      title: 'Lightning Roulette',
      category: 'live-casino',
      provider: 'Evolution',
      tag: '500X LIGHTNING',
      tagColor: 'bg-yellow-600',
      image: '/images/casino/lightning-roulette.webp',
      route: '/play/game/lightning-roulette'
    },
    {
      id: 'monopoly-big-baller',
      title: 'Big Baller Live',
      category: 'live-casino',
      provider: 'Evolution',
      tag: 'BINGO SHOW',
      tagColor: 'bg-sky-600',
      image: '/images/casino/monopoly-big-baller.webp',
      route: '/play/game/monopoly-big-baller'
    },

    // Indian Traditional Card Games
    {
      id: 'andar-bahar',
      title: 'Andar Bahar Live',
      category: 'indian-cards',
      provider: 'Ezugi',
      tag: 'INDIAN TOP',
      tagColor: 'bg-rose-600',
      image: '/images/casino/andar-bahar.webp',
      route: '/play/game/andar-bahar'
    },
    {
      id: 'royal-andar-bahar',
      title: 'Royal Andar Bahar',
      category: 'indian-cards',
      provider: 'Ezugi',
      tag: 'VIP CARDS',
      tagColor: 'bg-amber-600',
      image: '/images/casino/andar-bahar.webp',
      route: '/play/game/andar-bahar'
    },
    {
      id: 'teen-patti',
      title: 'Teen Patti Live',
      category: 'indian-cards',
      provider: 'Evolution',
      tag: '3-CARD POKER',
      tagColor: 'bg-emerald-600',
      image: '/images/casino/teen-patti.webp',
      route: '/play/game/andar-bahar'
    },

    // Table & Arcade Games
    {
      id: 'roulette',
      title: 'European Roulette',
      category: 'table',
      provider: 'Evolution',
      tag: 'CLASSIC TABLE',
      tagColor: 'bg-amber-600',
      image: '/images/casino/roulette-square.webp',
      route: '/play/game/roulette'
    },
    {
      id: 'baccarat',
      title: 'Speed Baccarat',
      category: 'table',
      provider: 'Pragmatic Play',
      tag: 'FAST DEAL',
      tagColor: 'bg-blue-600',
      image: '/images/casino/baccarat.webp',
      route: '/play/game/roulette'
    },
    {
      id: 'slots',
      title: 'Jackpot 777 Slots',
      category: 'table',
      provider: 'XY Slots',
      tag: 'MEGA JACKPOT',
      tagColor: 'bg-red-600',
      image: '/images/casino/slots.webp',
      route: '/play/game/roulette'
    },
    {
      id: 'hi-lo',
      title: 'Hi-Lo Predictor',
      category: 'table',
      provider: 'XY Games',
      tag: 'INSTANT WIN',
      tagColor: 'bg-teal-600',
      image: '/images/casino/hi-lo.webp',
      route: '/play/game/mines'
    },
    {
      id: 'dice',
      title: 'Lucky Dice',
      category: 'table',
      provider: 'XY Games',
      tag: 'PROVABLY FAIR',
      tagColor: 'bg-purple-600',
      image: '/images/casino/dice.webp',
      route: '/play/game/mines'
    }
  ];

  const CATEGORIES = [
    { id: 'all', label: 'All Games', count: ALL_GAMES.length, icon: Gamepad2 },
    { id: 'crash', label: 'Crash & Mines', count: 5, icon: TrendingUp },
    { id: 'live-casino', label: 'Live Casino Shows', count: 5, icon: Radio },
    { id: 'indian-cards', label: 'Indian Cards', count: 3, icon: Trophy },
    { id: 'table', label: 'Table & Arcade', count: 5, icon: Sparkles }
  ];

  // Filter games by category and search query
  const filteredGames = ALL_GAMES.filter((game) => {
    const matchesCategory = selectedCategory === 'all' || game.category === selectedCategory;
    const matchesSearch =
      game.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      game.provider.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleGameClick = (game) => {
    casinoAudio.playCasinoFanfare();
    if (game.interactive && game.id === 'aviator') {
      onOpenAviator();
    } else if (game.route) {
      navigate(game.route);
    } else {
      alert(`Launching ${game.title} Demo!`);
    }
  };

  return (
    <div className="flex-1 min-w-0 bg-[#0d0d0d] text-white p-3 sm:p-5 space-y-5">
      
      {/* 1. TOP BREADCRUMB & HEADER BANNER */}
      <div className="flex items-center justify-between pb-1 border-b border-amber-900/30">
        <button
          onClick={() => {
            casinoAudio.playOddsClick();
            navigate('/play');
          }}
          className="flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-[#ffde00] transition-colors py-1 px-2.5 rounded-lg bg-black/40 border border-white/10 hover:border-amber-400"
        >
          <ArrowLeft className="w-4 h-4 text-[#ffde00]" />
          <span>Back to Cricket &amp; Live Sports</span>
        </button>

        <span className="text-[11px] font-mono text-amber-400 font-bold hidden sm:inline">
          {filteredGames.length} GAMES AVAILABLE
        </span>
      </div>

      {/* Main Title Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#20080d] via-[#140609] to-[#20080d] border-2 border-[#c59b27] shadow-[0_0_20px_rgba(197,155,39,0.25)] p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
            <span className="text-xs font-mono font-bold text-[#ffde00] uppercase tracking-wider">
              XY BET CASINO &amp; MINI GAMES
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-wide uppercase mt-1">
            Mini Games &amp; Arcade Arena
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Play high-multiplier crash games, authentic Indian cards, live game shows, and instant fair table games.
          </p>
        </div>

        {/* Search input */}
        <div className="relative w-full sm:w-72 shrink-0">
          <input
            type="text"
            placeholder="Search mini games..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-black/60 border border-amber-500/40 focus:border-[#ffde00] rounded-xl px-3.5 py-2 pl-9 text-xs font-semibold text-white placeholder-slate-400 focus:outline-none shadow-inner"
          />
          <Search className="w-4 h-4 text-amber-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* 2. CATEGORY PILLS FILTER BAR */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => {
                casinoAudio.playOddsClick();
                setSelectedCategory(cat.id);
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 focus:outline-none ${
                isSelected
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-black shadow-md shadow-amber-500/30'
                  : 'bg-black/50 text-slate-300 hover:text-white hover:bg-black/80 border border-amber-500/30 hover:border-amber-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.label}</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                  isSelected ? 'bg-black/25 text-black font-black' : 'bg-white/10 text-slate-300'
                }`}
              >
                {cat.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3. COMPLETE GAMES GRID */}
      <div>
        {filteredGames.length === 0 ? (
          <div className="py-16 text-center text-slate-400 bg-black/40 border border-amber-500/30 rounded-2xl">
            <p className="text-sm font-bold text-white">No games match your search.</p>
            <p className="text-xs text-slate-400 mt-1">Try another search term or click 'All Games'.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-6 gap-3.5">
            {filteredGames.map((game) => (
              <div
                key={game.id}
                onClick={() => handleGameClick(game)}
                className="flex flex-col group cursor-pointer focus:outline-none"
              >
                {/* Square Game Artwork Container with Gold Shade Border */}
                <div className="relative aspect-[157/131] rounded-xl overflow-hidden bg-[#181818] border border-[#2b2b2b] hover:border-amber-400 shadow-[0_4px_12px_rgba(0,0,0,0.5)] transition-all">
                  <img
                    src={game.image}
                    alt={game.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />

                  {/* Multiplier / RTP Tag */}
                  {game.tag && (
                    <span
                      className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[8px] font-mono font-black text-white ${game.tagColor} shadow-md uppercase tracking-wider`}
                    >
                      {game.tag}
                    </span>
                  )}

                  {/* Hover Play Button Overlay */}
                  <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-[#ffde00] text-black flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </div>
                  </div>
                </div>

                {/* Game Title & Provider Underneath */}
                <div className="mt-1.5 px-0.5">
                  <div className="text-xs sm:text-sm font-semibold text-white group-hover:text-[#ffde00] truncate transition-colors">
                    {game.title}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {game.provider}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
