import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useCricketData } from '../../context/CricketDataContext';
import { useCasinoBetting } from '../../context/CasinoBettingContext';
import { isOngoingLiveMatch, deduplicateMatches } from '../../utils/matchFilters';
import {
  Radio,
  Search,
  Menu,
  X,
  Activity,
  Trophy,
  Calendar,
  CheckCircle,
  BarChart2,
  Users,
  Newspaper,
  Bell,
  Sparkles
} from 'lucide-react';

const NAV_LINKS = [
  { name: 'Home', to: '/' },
  { name: 'Live Scores', to: '/live' },
  { name: 'Schedule', to: '/schedule' },
  { name: 'Results', to: '/results' },
  { name: 'Series', to: '/series' },
  { name: 'Teams', to: '/teams' },
  { name: 'News', to: '/news' }
];

export function Navbar() {
  const { socketConnected, matches } = useCricketData();
  const { triggerCasinoIntro } = useCasinoBetting();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const liveMatchesCount = deduplicateMatches(matches).filter(isOngoingLiveMatch).length;

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/live?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const handleBettingClick = () => {
    setMobileMenuOpen(false);
    triggerCasinoIntro();
  };

  return (
    <header className="sticky top-0 z-50 bg-[#0a192f] text-white border-b border-[#1b2b48] shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-sky-500 to-cyan-400 flex items-center justify-center font-black text-white text-lg tracking-tighter shadow-md shadow-cyan-500/20 group-hover:scale-105 transition-transform">
              <span className="font-mono">XY</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tight leading-none text-white">
                XY <span className="text-cyan-400">CRICKET</span>
              </span>
              <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase leading-none mt-0.5">
                Real-Time Match Hub
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-1">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.name}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-colors relative ${
                    isActive
                      ? 'bg-sky-500/15 text-cyan-400 border border-cyan-400/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`
                }
              >
                {link.name}
                {link.name === 'Live Scores' && liveMatchesCount > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-500 text-white animate-pulse">
                    {liveMatchesCount}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right Tools: BETTING Button with Ringing Bell + Live Feed + Search */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* PROMINENT BETTING BUTTON WITH RINGING BELL */}
            <button
              onClick={handleBettingClick}
              className="relative inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:from-yellow-300 hover:to-amber-400 text-slate-950 font-black text-[11px] sm:text-xs uppercase tracking-wider shadow-lg shadow-yellow-500/35 border border-yellow-300 transform hover:scale-105 active:scale-95 transition-all cursor-pointer animate-gold-glow group"
              title="Test Ur Luck - Enter Cricket Betting & Casino Arena"
            >
              {/* Ringing bell icon */}
              <Bell className="w-4 h-4 text-slate-950 animate-bell-ring fill-slate-950" />
              <span className="font-black">BETTING</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-900 animate-pulse hidden sm:inline" />

              {/* Glowing notification ping */}
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
              </span>
            </button>

            {/* Live Data Socket Pill (Desktop & Tablet) */}
            <div
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                socketConnected
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
              }`}
              title={socketConnected ? 'Connected to LiveStream Browser Real-Time Stream' : 'Connecting to Live Feed...'}
            >
              <span className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
              <span className="font-mono">{socketConnected ? 'FEED: LIVE' : 'RECONNECTING'}</span>
            </div>

            {/* Search Input (Desktop) */}
            <form onSubmit={handleSearch} className="relative hidden xl:block">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search matches..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-[#112240] border border-[#233554] rounded-full pl-8 pr-3 py-1 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400 w-36 transition-all"
              />
            </form>

            {/* Mobile Hamburger Button */}
            <div className="flex lg:hidden items-center">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0a192f] border-t border-[#1b2b48] px-4 pt-3 pb-4 space-y-2">
          {/* Mobile Full-Width BETTING CTA */}
          <button
            onClick={handleBettingClick}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-yellow-500/30 border border-yellow-300 active:scale-95 transition-all"
          >
            <Bell className="w-4 h-4 animate-bell-ring fill-slate-950" />
            <span>ENTER BETTING &amp; CASINO ARENA</span>
            <Sparkles className="w-4 h-4 text-amber-950" />
          </button>

          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.name}
              to={link.to}
              end={link.to === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-md text-sm font-semibold ${
                  isActive
                    ? 'bg-cyan-500/20 text-cyan-400 font-bold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              {link.name}
            </NavLink>
          ))}
          <form onSubmit={handleSearch} className="pt-2">
            <input
              type="text"
              placeholder="Search matches..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#112240] border border-[#233554] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400"
            />
          </form>
        </div>
      )}
    </header>
  );
}

export default Navbar;
