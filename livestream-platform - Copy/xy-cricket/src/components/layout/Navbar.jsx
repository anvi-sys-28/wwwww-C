import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useCricketData } from '../../context/CricketDataContext';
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
  Newspaper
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

  return (
    <header className="sticky top-0 z-50 bg-[#0a192f] text-white border-b border-[#1b2b48] shadow-md">
      {/* Top Banner (Optional subtle sub-bar or main header) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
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
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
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

          {/* Right Tools: Live telemetry badge + Search + User */}
          <div className="hidden sm:flex items-center gap-3">
            {/* Live Data Socket Pill */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                socketConnected
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
              }`}
              title={socketConnected ? 'Connected to LiveStream Browser Real-Time Stream' : 'Connecting to Live Feed...'}
            >
              <span className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
              <span className="font-mono">{socketConnected ? 'FEED: LIVE' : 'RECONNECTING'}</span>
            </div>

            {/* Search Input */}
            <form onSubmit={handleSearch} className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search matches, series..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-[#112240] border border-[#233554] rounded-full pl-8 pr-3 py-1 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400 w-36 lg:w-48 transition-all"
              />
            </form>
          </div>

          {/* Mobile Hamburger Button */}
          <div className="flex md:hidden items-center gap-2">
            <div
              className={`w-2.5 h-2.5 rounded-full ${socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`}
              title={socketConnected ? 'Live' : 'Offline'}
            />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#0a192f] border-t border-[#1b2b48] px-4 pt-2 pb-4 space-y-1">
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
