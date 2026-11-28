import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronDown
} from 'lucide-react';
import { casinoAudio } from '../../utils/casinoAudio';

export default function ParimatchSidebar({
  activeSport = 'cricket',
  setActiveSport,
  isOpen,
  onCloseMobile,
  liveMatches = [],
  selectedMatchId,
  onSelectSidebarMatch
}) {
  const [liveCricketOpen, setLiveCricketOpen] = useState(true);

  // Filter out any finished or completed matches so count immediately drops without delay
  const activeLiveCricket = liveMatches.filter(m => {
    const st = (m.matchStatus || m.status || 'LIVE').toUpperCase();
    return !st.includes('COMPLETED') && !st.includes('FINISHED');
  });

  // Sports list: real count for Cricket from browser feed, 0 for undeveloped sports
  const SPORTS_LIST = [
    { id: 'cricket', label: 'Cricket', iconSrc: '/images/sports/cricket.webp', count: activeLiveCricket.length || 0 },
    { id: 'football', label: 'Football', iconSrc: '/images/sports/football.webp', count: 0 },
    { id: 'basketball', label: 'Basketball', iconSrc: '/images/sports/basketball.webp', count: 0 },
    { id: 'tennis', label: 'Tennis', iconSrc: '/images/sports/tennis.webp', count: 0 },
    { id: 'table-tennis', label: 'Table Tennis', iconSrc: '/images/sports/table-tennis.webp', count: 0 },
    { id: 'horse-racing', label: 'Horse Racing', iconSrc: '/images/sports/horse-racing.webp', count: 0 },
  ];

  return (
    <aside
      className={`fixed lg:sticky top-14 sm:top-16 z-30 h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)] shrink-0 overflow-y-auto no-scrollbar transition-all duration-300 ease-in-out ${
        isOpen
          ? 'w-64 translate-x-0 opacity-100 border-r-2 border-[#c59b27]'
          : 'w-0 -translate-x-full opacity-0 pointer-events-none border-r-0 overflow-hidden'
      }`}
    >
      {/* Luxury Damask Wallpaper with 35% Black Filter (+20% increase) */}
      <div
        className="w-64 absolute inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url('/images/sidebar-damask-bg.webp')`,
          filter: 'brightness(0.70)'
        }}
      >
        {/* 35% Black Filter Overlay for background */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.35)' }}
        />
      </div>

      {/* Sidebar Content: Fixed 256px width so it slides without deforming */}
      <div className="w-64 relative z-10 py-4 px-3 space-y-1">
        
        {/* Sports List: Active item has gold neon pill border; Inactive items sit directly on wallpaper */}
        <div className="space-y-1.5">
          {SPORTS_LIST.map((item) => {
            const isActive = activeSport === item.id;

            if (isActive) {
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    casinoAudio.playOddsClick();
                    setActiveSport(item.id);
                    if (window.innerWidth < 1024) onCloseMobile();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-full bg-gradient-to-r from-[#2c090d]/90 via-[#1b0609]/95 to-[#2c090d]/90 border-2 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.5)] transition-all group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.iconSrc}
                      alt={item.label}
                      className="w-5 h-5 object-contain shrink-0 drop-shadow"
                      loading="lazy"
                    />
                    <span className="text-[#ffde00] font-black text-sm tracking-wide truncate">
                      {item.label}
                    </span>
                  </div>

                  {item.count !== undefined && (
                    <span className="bg-[#e11d48] text-white font-black text-xs px-2.5 py-0.5 rounded-full shadow-sm shrink-0">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            }

            // Inactive items: No container box, sits directly on wallpaper with clean pill count
            return (
              <button
                key={item.id}
                onClick={() => {
                  casinoAudio.playOddsClick();
                  setActiveSport(item.id);
                  if (window.innerWidth < 1024) onCloseMobile();
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-100 hover:text-white hover:bg-white/10 transition-all group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.iconSrc}
                    alt={item.label}
                    className="w-5 h-5 object-contain shrink-0 drop-shadow"
                    loading="lazy"
                  />
                  <span className="text-white font-bold text-sm tracking-wide truncate">
                    {item.label}
                  </span>
                </div>

                {item.count !== undefined && (
                  <span className="border border-white/20 bg-black/40 text-slate-200 text-xs px-2.5 py-0.5 rounded-full font-mono font-medium shrink-0">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Ornamental Gold Divider with Diamond */}
        <div className="py-3 flex items-center justify-center gap-2 px-2">
          <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#c59b27] to-amber-500/80" />
          <div className="w-2.5 h-2.5 rotate-45 border border-amber-400 bg-amber-950 shadow-[0_0_8px_rgba(245,158,11,0.9)]" />
          <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#c59b27] to-amber-500/80" />
        </div>

        {/* SECTION: LIVE CRICKET (Gold Neon Pill Button matching reference image) */}
        <div>
          <button
            onClick={() => setLiveCricketOpen(!liveCricketOpen)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-full bg-gradient-to-r from-[#2c090d]/90 via-[#1b0609]/95 to-[#2c090d]/90 border-2 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.5)] transition-all group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-3 h-3 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e] shrink-0 animate-pulse" />
              <span className="text-[#ffde00] font-black text-xs tracking-wider uppercase truncate">
                LIVE CRICKET
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="bg-[#e11d48] text-white font-black text-xs px-2.5 py-0.5 rounded-full shadow-sm">
                {activeLiveCricket.length}
              </span>
              {liveCricketOpen ? (
                <ChevronDown className="w-4 h-4 text-amber-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-amber-400" />
              )}
            </div>
          </button>

          {/* Ongoing Live Matches Dropdown */}
          {liveCricketOpen && (
            <div className="mt-2 space-y-1.5 pl-1">
              {activeLiveCricket.length === 0 ? (
                <div className="p-3 text-center text-xs text-slate-300 italic bg-black/60 rounded-xl border border-amber-500/40 backdrop-blur-sm">
                  Connecting to live matches...
                </div>
              ) : (
                activeLiveCricket.map((m, idx) => {
                  const mId = m.externalMatchId || m.matchId || m._id || `m-${idx}`;
                  const teamA = m.teams?.teamA?.name || m.battingTeam || m.teamA || 'Team A';
                  const teamB = m.teams?.teamB?.name || m.bowlingTeam || m.teamB || 'Team B';
                  const scoreObj = m.currentScore || m.scores?.teamA || {};
                  const runs = scoreObj.runs ?? 0;
                  const wickets = scoreObj.wickets ?? 0;
                  const overs = scoreObj.overs || m.currentOvers || '0.0';
                  const isSelected = selectedMatchId === mId;

                  return (
                    <button
                      key={mId}
                      onClick={() => {
                        casinoAudio.playOddsClick();
                        if (onSelectSidebarMatch) onSelectSidebarMatch(m);
                        if (window.innerWidth < 1024) onCloseMobile();
                      }}
                      className={`w-full text-left p-2.5 rounded-xl text-xs transition-all border backdrop-blur-sm shadow-md ${
                        isSelected
                          ? 'bg-[#221c16]/95 border-[#ffde00] text-white shadow-[0_0_10px_rgba(255,222,0,0.3)]'
                          : 'bg-black/65 hover:bg-[#1a141c]/90 border-amber-500/40 hover:border-amber-400 text-slate-200'
                      }`}
                    >
                      {/* Tournament / League title */}
                      <div className="text-[9px] text-slate-400 truncate font-medium flex items-center justify-between">
                        <span className="truncate">{m.seriesName || m.tournament || 'T20 Match'}</span>
                        <span className="text-rose-400 font-mono font-bold shrink-0 ml-1">LIVE</span>
                      </div>

                      {/* Teams & Real-Time Score */}
                      <div className="mt-1 font-bold text-slate-200 truncate flex items-center justify-between">
                        <span className="truncate">{teamA} vs {teamB}</span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between text-[11px] font-mono">
                        <span className="text-[#ffde00] font-bold">
                          {runs}/{wickets} <span className="text-[10px] text-slate-400 font-normal">({overs} ov)</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

      </div>
    </aside>
  );
}
