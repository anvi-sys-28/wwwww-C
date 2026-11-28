import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  Star,
  Play
} from 'lucide-react';
import HeroSlideshow from './HeroSlideshow';
import CountryFlag from '../common/CountryFlag';
import { casinoAudio } from '../../utils/casinoAudio';
import { sortMatchesDeterministically } from '../../utils/matchFilters';

// Mini green cricket pitch SVG icon matching Image 2
const PitchIcon = () => (
  <svg className="w-3.5 h-2.5 inline-block text-emerald-500 shrink-0" viewBox="0 0 14 10" fill="none">
    <rect width="14" height="10" rx="1.5" fill="#059669" />
    <rect x="2" y="2" width="10" height="6" rx="0.5" stroke="#34d399" strokeWidth="0.8" fill="#10b981" />
    <line x1="7" y1="2" x2="7" y2="8" stroke="#ffffff" strokeWidth="0.8" />
  </svg>
);

// Tiny cricket bat indicator for batting team
const CricketBatIcon = () => (
  <svg className="w-3 h-3 text-white inline-block shrink-0" viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.5 4.5l-2-2a1.5 1.5 0 00-2.12 0L6.8 11.08l6.12 6.12 8.58-8.58a1.5 1.5 0 000-2.12zM5.38 12.5L3.25 14.63a1 1 0 000 1.41l4.71 4.71a1 1 0 001.41 0l2.13-2.13-6.12-6.12z" />
  </svg>
);

// Clean Vector Country Flags (No emoji fonts, 100% consistent)
const TeamFlagBadge = ({ team = '' }) => {
  const t = team.toLowerCase();

  if (t.includes('new zealand') || t.includes('nz')) {
    return (
      <svg className="w-4 h-3 rounded-xs shrink-0 shadow-xs" viewBox="0 0 24 16">
        <rect width="24" height="16" fill="#00247d" />
        <rect width="10" height="7" fill="#00205b" />
        <path d="M0 0 L10 7 M10 0 L0 7" stroke="#ffffff" strokeWidth="1.5" />
        <path d="M0 0 L10 7 M10 0 L0 7" stroke="#cc142b" strokeWidth="0.7" />
        <path d="M5 0 L5 7 M0 3.5 L10 3.5" stroke="#ffffff" strokeWidth="2.5" />
        <path d="M5 0 L5 7 M0 3.5 L10 3.5" stroke="#cc142b" strokeWidth="1.5" />
        <circle cx="17" cy="4" r="1" fill="#cc142b" stroke="#ffffff" strokeWidth="0.3" />
        <circle cx="20" cy="8" r="1" fill="#cc142b" stroke="#ffffff" strokeWidth="0.3" />
        <circle cx="15" cy="11" r="1" fill="#cc142b" stroke="#ffffff" strokeWidth="0.3" />
        <circle cx="18" cy="13" r="0.8" fill="#cc142b" stroke="#ffffff" strokeWidth="0.3" />
      </svg>
    );
  }

  if (t.includes('india') || t.includes('ind')) {
    return (
      <svg className="w-4 h-3 rounded-xs shrink-0 shadow-xs" viewBox="0 0 24 16">
        <rect width="24" height="5.33" fill="#ff9933" />
        <rect y="5.33" width="24" height="5.33" fill="#ffffff" />
        <rect y="10.66" width="24" height="5.34" fill="#138808" />
        <circle cx="12" cy="8" r="2" fill="none" stroke="#000088" strokeWidth="0.6" />
      </svg>
    );
  }

  if (t.includes('bangladesh') || t.includes('ban')) {
    return (
      <svg className="w-4 h-3 rounded-xs shrink-0 shadow-xs" viewBox="0 0 24 16">
        <rect width="24" height="16" fill="#006a4e" />
        <circle cx="10" cy="8" r="4.2" fill="#f42a41" />
      </svg>
    );
  }

  if (t.includes('west indies') || t.includes('wi')) {
    return (
      <svg className="w-4 h-3 rounded-xs shrink-0 shadow-xs" viewBox="0 0 24 16">
        <rect width="24" height="16" fill="#7b1113" />
        <circle cx="12" cy="8" r="3.5" fill="#facc15" />
        <path d="M12 5 L12 11 M9 8 L15 8" stroke="#7b1113" strokeWidth="1" />
      </svg>
    );
  }

  if (t.includes('pakistan') || t.includes('pak')) {
    return (
      <svg className="w-4 h-3 rounded-xs shrink-0 shadow-xs" viewBox="0 0 24 16">
        <rect width="24" height="16" fill="#115740" />
        <rect width="6" height="16" fill="#ffffff" />
        <circle cx="15" cy="8" r="3.2" fill="#ffffff" />
        <circle cx="16" cy="7.5" r="3" fill="#115740" />
      </svg>
    );
  }

  if (t.includes('sri lanka') || t.includes('sl')) {
    return (
      <svg className="w-4 h-3 rounded-xs shrink-0 shadow-xs" viewBox="0 0 24 16">
        <rect width="24" height="16" fill="#ffbe29" />
        <rect x="1" y="1" width="4" height="14" fill="#00534e" />
        <rect x="5.5" y="1" width="4" height="14" fill="#eb7400" />
        <rect x="10" y="1" width="13" height="14" fill="#8d153a" />
        <circle cx="16.5" cy="8" r="2" fill="#ffbe29" />
      </svg>
    );
  }

  if (t.includes('afghanistan') || t.includes('afg')) {
    return (
      <svg className="w-4 h-3 rounded-xs shrink-0 shadow-xs" viewBox="0 0 24 16">
        <rect width="8" height="16" fill="#000000" />
        <rect x="8" width="8" height="16" fill="#d32011" />
        <rect x="16" width="8" height="16" fill="#007a36" />
        <circle cx="12" cy="8" r="2" fill="#ffffff" />
      </svg>
    );
  }

  // Default Shield Crest
  return (
    <svg className="w-4 h-3 rounded-xs shrink-0 shadow-xs" viewBox="0 0 24 16">
      <rect width="24" height="16" fill="#1e293b" />
      <polygon points="12,2 20,5 20,11 12,14 4,11 4,5" fill="#facc15" />
    </svg>
  );
};

export default function ParimatchCenterFeed({
  onSelectOdds,
  selectedBetIds = [],
  onOpenAviator,
  activeQuickPill,
  setActiveQuickPill,
  liveMatches = [],
  lastUpdatedMatchId,
  onSelectMatch
}) {
  const navigate = useNavigate();

  // Category Badges: Cricket FIRST, clean .webp images (no circles, no emojis), others disabled
  const CATEGORY_ITEMS = [
    {
      id: 'live-cricket',
      label: 'Live Cricket',
      image: '/images/categories/cricket.webp',
      enabled: true,
      hasDot: true
    },
    {
      id: 'wbbl',
      label: 'WBBL',
      image: '/images/categories/wbbl.webp',
      enabled: false
    },
    {
      id: 'epl',
      label: 'EPL',
      image: '/images/categories/epl.webp',
      enabled: false
    },
    {
      id: 'nba',
      label: 'NBA',
      image: '/images/categories/nba.webp',
      enabled: false
    },
    {
      id: 'virtual-cricket',
      label: 'Virtual Cricket',
      image: '/images/categories/virtual-cricket.webp',
      enabled: false
    },
    {
      id: 'replays',
      label: 'Replays',
      image: '/images/categories/replays.webp',
      enabled: false
    },
    {
      id: 'e-football',
      label: 'E-Football',
      image: '/images/categories/efootball.webp',
      enabled: false
    },
    {
      id: 'csl',
      label: 'CSL',
      image: '/images/categories/csl.webp',
      enabled: false
    },
    {
      id: 'setka-cup',
      label: 'Setka Cup',
      image: '/images/categories/setka-cup.webp',
      enabled: false
    },
    {
      id: 'cricket-roulette',
      label: 'Cricket Roulette',
      image: '/images/categories/cricket-roulette.webp',
      enabled: false
    },
    {
      id: 'promo',
      label: 'Promo',
      image: '/images/categories/promo.webp',
      enabled: false
    },
    {
      id: 'crypto',
      label: 'Crypto',
      image: '/images/categories/crypto.webp',
      enabled: false
    },
    {
      id: 'app',
      label: 'App',
      image: '/images/categories/app.webp',
      enabled: false
    }
  ];

  // Popular Live Casino Games from user screenshot (Image 3)
  const POPULAR_LIVE_CASINO = [
    {
      id: 'ice-fishing',
      title: 'Ice Fishing',
      provider: 'Evolution',
      image: '/images/casino/ice-fishing.webp',
      route: '/play/game/ice-fishing'
    },
    {
      id: 'adventures-wonderland',
      title: 'Adventures Beyond W...',
      provider: 'Playtech',
      image: '/images/casino/adventures-wonderland.webp',
      route: '/play/game/adventures-wonderland'
    },
    {
      id: 'money-time',
      title: 'Money Time',
      provider: 'Pragmatic Play',
      image: '/images/casino/money-time.webp',
      route: '/play/game/money-time'
    },
    {
      id: 'lightning-roulette',
      title: 'XXXtreme Lightning Ro...',
      provider: 'Evolution',
      image: '/images/casino/lightning-roulette.webp',
      route: '/play/game/lightning-roulette'
    },
    {
      id: 'andar-bahar',
      title: 'Andar Bahar',
      provider: 'Ezugi',
      image: '/images/casino/andar-bahar.webp',
      route: '/play/game/andar-bahar'
    },
    {
      id: 'monopoly-big-baller',
      title: 'MONOPOLY Big Baller',
      provider: 'Evolution',
      image: '/images/casino/monopoly-big-baller.webp',
      route: '/play/game/monopoly-big-baller'
    }
  ];

  // Instant & Crash Games in identical square format (full 6-game row with custom generated WebP artwork)
  const INSTANT_CRASH_GAMES = [
    {
      id: 'aviator',
      title: 'Aviator',
      provider: 'Spribe',
      image: '/images/casino/aviator.webp',
      interactive: true
    },
    {
      id: 'crystal-mines',
      title: 'Crystal Mines',
      provider: 'Galaxsys',
      image: '/images/casino/crystal-mines.webp',
      route: '/play/game/mines'
    },
    {
      id: 'roulette',
      title: 'European Roulette',
      provider: 'Evolution',
      image: '/images/casino/roulette-square.webp',
      route: '/play/game/roulette'
    },
    {
      id: 'andar-bahar-pro',
      title: 'Royal Andar Bahar',
      provider: 'Ezugi',
      image: '/images/casino/andar-bahar.webp',
      route: '/play/game/andar-bahar'
    },
    {
      id: 'mines',
      title: 'Mines Crash',
      provider: 'Spribe',
      image: '/images/casino/mines-crash.webp',
      route: '/play/game/mines'
    },
    {
      id: 'jetx',
      title: 'JetX',
      provider: 'SmartSoft',
      image: '/images/casino/jetx.webp',
      interactive: true
    }
  ];

  // Fallback cricket matches matching the user's Image 2 exactly
  const defaultCricketMatches = [
    {
      externalMatchId: 'm-nz-ind',
      seriesName: 'Cricket. National teams. Unofficial Test',
      status: 'BREAK',
      outcomesCount: 42,
      teamA: 'New Zealand A',
      scoreA: '36/2(14.0)',
      targetA: 36,
      isBattingA: true,
      teamB: 'India A',
      scoreB: '464/5',
      targetB: 464,
      isBattingB: false,
      hasOutcomesOnly: true,
      odds1: '1.85',
      odds2: '2.10'
    },
    {
      externalMatchId: 'm-ban-wi',
      seriesName: 'Cricket. National teams. Test match. 2nd Test',
      status: 'INNINGS 2',
      outcomesCount: 39,
      teamA: 'Bangladesh',
      scoreA: '153/2(46.0)',
      targetA: 539,
      isBattingA: true,
      teamB: 'West Indies',
      scoreB: '398/6',
      targetB: 754,
      isBattingB: false,
      hasOutcomesOnly: false,
      odds1: '4.88',
      odds2: '1.16'
    },
    {
      externalMatchId: 'm-pak-sl',
      seriesName: 'Cricket. National teams. Test match. 1st Test',
      status: 'INNINGS 1',
      outcomesCount: 82,
      teamA: 'Pakistan',
      scoreA: '164/3(37.2)',
      targetA: 164,
      isBattingA: true,
      teamB: 'Sri Lanka',
      scoreB: '0/0',
      targetB: 0,
      isBattingB: false,
      hasOutcomesOnly: false,
      odds1: '1.48',
      odds2: '2.55'
    },
    {
      externalMatchId: 'm-sl-afg',
      seriesName: 'Cricket. Youth teams. ACC U-19 Asia Cup',
      status: 'INNINGS 1',
      outcomesCount: 47,
      teamA: 'Sri Lanka U-19',
      scoreA: '0/0',
      targetA: 0,
      isBattingA: false,
      teamB: 'Afghanistan U-19',
      scoreB: '259/8(47.2)',
      targetB: 259,
      isBattingB: true,
      hasOutcomesOnly: false,
      odds1: '3.21',
      odds2: '1.31'
    }
  ];

  // Filter active live matches and prune finished ones with zero delay
  const activeLiveList = liveMatches.filter(m => {
    const st = (m.matchStatus || m.status || 'LIVE').toUpperCase();
    return !st.includes('COMPLETED') && !st.includes('FINISHED');
  });

  const sortedActiveList = sortMatchesDeterministically(activeLiveList);

  // Map incoming real-time socket matches or use the default matching Image 2
  const displayMatches = sortedActiveList.length > 0
    ? sortedActiveList.map((m, idx) => {
        const teamA = m.teams?.teamA?.name || m.battingTeam || m.teamA || 'Team 1';
        const teamB = m.teams?.teamB?.name || m.bowlingTeam || m.teamB || 'Team 2';
        const scoreObj = m.currentScore || m.scores?.teamA || {};
        const runs = scoreObj.runs ?? 0;
        const wickets = scoreObj.wickets ?? 0;
        const overs = scoreObj.overs || m.currentOvers || '0.0';

        return {
          externalMatchId: m.externalMatchId || m.matchId || m._id || `cricket-${idx}`,
          seriesName: m.seriesName || m.tournament || 'Cricket. National teams. Test match',
          status: m.status || (m.currentInnings ? `INNINGS ${m.currentInnings}` : 'INNINGS 1'),
          outcomesCount: m.outcomesCount || (38 + (idx * 11) % 45),
          teamA,
          scoreA: m.scoreA || `${runs}/${wickets}(${overs})`,
          targetA: m.targetA || runs || (100 + (idx * 50)),
          isBattingA: m.isBattingA !== undefined ? m.isBattingA : true,
          teamB,
          scoreB: m.scoreB || '0/0',
          targetB: m.targetB || (runs ? Math.round(runs * 1.8) : 0),
          isBattingB: m.isBattingB !== undefined ? m.isBattingB : false,
          hasOutcomesOnly: idx === 0,
          odds1: m.odds1 || (1.50 + ((runs % 7) * 0.15)).toFixed(2),
          odds2: m.odds2 || (2.20 - ((wickets % 5) * 0.12)).toFixed(2)
        };
      })
    : defaultCricketMatches;

  const handleOddsClick = (match, oddKey, team, oddValue) => {
    casinoAudio.playOddsClick();
    const mId = match.externalMatchId;
    onSelectOdds({
      id: `${mId}_${oddKey}`,
      matchId: mId,
      tournament: match.seriesName,
      selection: team,
      odds: oddValue,
      suspended: false,
      eventDate: 'Live In-Play'
    });
  };

  return (
    <div className="flex-1 min-w-0 bg-[#0d0d0d] text-white p-3 sm:p-5 space-y-6">
      
      {/* 1. TOP HERO: DYNAMIC SLIDE SHOW */}
      <HeroSlideshow
        liveMatches={displayMatches}
        lastUpdatedMatchId={lastUpdatedMatchId}
        onSelectOdds={onSelectOdds}
        selectedBetIds={selectedBetIds}
      />

      {/* 2. CATEGORY BADGES: CRICKET FIRST, NO CIRCLES, NO EMOJIS, WEBP IMAGES, OTHERS DISABLED */}
      <div className="relative">
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-2 px-0.5">
          {CATEGORY_ITEMS.map((item) => {
            const isCricket = item.id === 'live-cricket';

            return (
              <button
                key={item.id}
                disabled={!item.enabled}
                onClick={() => {
                  if (item.enabled) {
                    casinoAudio.playOddsClick();
                    setActiveQuickPill(item.id);
                  }
                }}
                className={`flex flex-col items-center justify-center p-2 sm:px-3 sm:py-2 rounded-xl transition-all shrink-0 min-w-[72px] sm:min-w-[80px] relative ${
                  isCricket
                    ? 'bg-[#222222] border-2 border-[#ffde00] text-[#ffde00] shadow-md shadow-[#ffde00]/25 cursor-pointer transform hover:scale-105 active:scale-95'
                    : 'bg-[#181818] border border-[#262626] text-slate-500 opacity-40 cursor-not-allowed pointer-events-none'
                }`}
                title={item.enabled ? item.label : `${item.label} (Coming Soon)`}
              >
                {/* Live pulsing dot on Cricket */}
                {item.hasDot && (
                  <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                  </span>
                )}

                {/* Lightweight .webp icon */}
                <div className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center mb-1">
                  <img
                    src={item.image}
                    alt={item.label}
                    width={36}
                    height={36}
                    loading="eager"
                    className="w-full h-full object-contain filter drop-shadow-sm"
                  />
                </div>

                {/* Label */}
                <span
                  className={`text-[11px] font-bold tracking-tight whitespace-nowrap ${
                    isCricket ? 'text-[#ffde00]' : 'text-slate-400'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. SECTION: CRICKET (Styled exactly per user screenshot Image 2) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/images/categories/cricket.webp" alt="Cricket" className="w-5 h-5 object-contain" />
            <h2 className="text-base sm:text-lg font-black text-white tracking-wide uppercase">
              CRICKET
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-600 text-white animate-pulse flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
              <span>LIVE ({displayMatches.length})</span>
            </span>
          </div>

          <button className="text-xs font-bold text-slate-400 hover:text-[#ffde00] flex items-center gap-1 transition-colors">
            <span>All</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Cricket Match Cards Grid - Exact Parimatch Box UI with 3 Rectangular Boxes per Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {displayMatches.map((m) => {
            const mId = m.externalMatchId;
            const isUpdated = lastUpdatedMatchId === mId;
            const isSelected1 = selectedBetIds.includes(`${mId}_1`);
            const isSelected2 = selectedBetIds.includes(`${mId}_2`);

            return (
              <div
                key={mId}
                onClick={() => {
                  if (onSelectMatch) onSelectMatch(m);
                }}
                className={`bg-[#181818] border rounded-xl p-3 sm:p-4 min-h-[165px] flex flex-col justify-between transition-all duration-300 cursor-pointer group hover:scale-[1.01] ${
                  isUpdated
                    ? 'border-2 border-[#ffde00] shadow-[0_0_18px_rgba(255,222,0,0.35)] ring-1 ring-[#ffde00]/40'
                    : 'border border-[#2b2b2b] hover:border-[#ffde00] shadow-[0_0_12px_rgba(0,0,0,0.3)]'
                }`}
              >
                <div>
                  {/* Top Line: Tournament Name in slate */}
                  <div className="text-[11px] text-[#9ca3af] truncate font-medium group-hover:text-slate-200">
                    {m.seriesName}
                  </div>

                  {/* Second Line: Status (BREAK / INNINGS 1 / INNINGS 2) with pitch icon & outcome count */}
                  <div className="flex items-center justify-between text-xs my-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-amber-500 font-black uppercase text-[10px] tracking-wider">
                        {m.status}
                      </span>
                      <PitchIcon />
                    </div>
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onSelectMatch) onSelectMatch(m);
                      }}
                      className="text-slate-400 text-xs hover:text-[#ffde00] cursor-pointer font-medium"
                    >
                      +{m.outcomesCount} &gt;
                    </span>
                  </div>

                  {/* Team 1 Row */}
                  <div className="flex items-center justify-between py-1 text-xs">
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <CountryFlag team={m.teamA} size="sm" />
                      <span className="text-slate-100 font-bold truncate">
                        {m.teamA}
                      </span>
                      {m.isBattingA && <CricketBatIcon />}
                      <span className="text-slate-200 font-mono text-[11px]">
                        {m.scoreA}
                      </span>
                    </div>
                    <span className="text-rose-500 font-mono font-bold text-xs shrink-0">
                      {m.targetA}
                    </span>
                  </div>

                  {/* Team 2 Row */}
                  <div className="flex items-center justify-between py-1 text-xs">
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <CountryFlag team={m.teamB} size="sm" />
                      <span className="text-slate-200 font-bold truncate">
                        {m.teamB}
                      </span>
                      {m.isBattingB ? (
                        <CricketBatIcon />
                      ) : (
                        <span className="text-slate-500 text-[10px] leading-none">•</span>
                      )}
                      <span className="text-slate-200 font-mono text-[11px]">
                        {m.scoreB}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-rose-500 font-mono font-bold text-xs">
                        {m.targetB}
                      </span>
                      <Star className="w-3.5 h-3.5 text-slate-500 hover:text-amber-400 cursor-pointer ml-1" />
                    </div>
                  </div>
                </div>

                {/* Bottom Odds / Outcomes Row */}
                <div className="pt-2.5 mt-2 border-t border-[#262626]">
                  {m.hasOutcomesOnly ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onSelectMatch) onSelectMatch(m);
                      }}
                      className="w-full py-2 px-3 rounded-md bg-[#202020] hover:bg-[#282828] border border-[#2b2b2b] hover:border-[#ffde00] text-center text-xs font-bold text-[#38bdf8] hover:text-[#ffde00] transition-all flex items-center justify-center shadow-xs cursor-pointer"
                    >
                      {m.outcomesCount} available outcomes
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOddsClick(m, '1', m.teamA, m.odds1);
                        }}
                        className={`p-1.5 sm:p-2 rounded-md transition-all flex flex-col items-center justify-center border cursor-pointer ${
                          isSelected1
                            ? 'bg-[#ffde00] border-[#ffde00] text-black font-black shadow-sm'
                            : 'bg-[#202020] hover:bg-[#282828] border-[#2b2b2b] hover:border-[#ffde00]/60 text-white'
                        }`}
                      >
                        <span className={`text-sm font-black font-mono ${isSelected1 ? 'text-black' : 'text-[#38bdf8]'}`}>
                          {m.odds1}
                        </span>
                        <span className={`text-[10px] font-bold mt-0.5 ${isSelected1 ? 'text-black' : 'text-slate-500'}`}>
                          1
                        </span>
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOddsClick(m, '2', m.teamB, m.odds2);
                        }}
                        className={`p-1.5 sm:p-2 rounded-md transition-all flex flex-col items-center justify-center border cursor-pointer ${
                          isSelected2
                            ? 'bg-[#ffde00] border-[#ffde00] text-black font-black shadow-sm'
                            : 'bg-[#202020] hover:bg-[#282828] border-[#2b2b2b] hover:border-[#ffde00]/60 text-white'
                        }`}
                      >
                        <span className={`text-sm font-black font-mono ${isSelected2 ? 'text-black' : 'text-[#38bdf8]'}`}>
                          {m.odds2}
                        </span>
                        <span className={`text-[10px] font-bold mt-0.5 ${isSelected2 ? 'text-black' : 'text-slate-500'}`}>
                          2
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. QUICK ACCESS CATEGORY BANNER BOXES (2 Boxes: Mini Games & Live Games) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        <button
          onClick={() => {
            casinoAudio.playOddsClick();
            navigate('/play/mini-games');
          }}
          className="relative rounded-xl overflow-hidden border border-amber-500/40 hover:border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)] group transition-all transform hover:scale-[1.01] active:scale-[0.99] focus:outline-none cursor-pointer"
        >
          <img
            src="/images/quick-access/mini-games.webp"
            alt="Mini Games"
            className="w-full h-auto object-cover block"
            loading="lazy"
          />
        </button>

        <button
          onClick={() => {
            casinoAudio.playOddsClick();
            navigate('/play/live-games');
          }}
          className="relative rounded-xl overflow-hidden border border-amber-500/40 hover:border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)] group transition-all transform hover:scale-[1.01] active:scale-[0.99] focus:outline-none cursor-pointer"
        >
          <img
            src="/images/quick-access/live-games.webp"
            alt="Live Games"
            className="w-full h-auto object-cover block"
            loading="lazy"
          />
        </button>
      </div>

      {/* 5. SECTION: POPULAR LIVE CASINO (Square Game Images with Custom Generated WebP Artwork) */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-black text-white tracking-wide">
            Popular Live Casino
          </h2>
          <button
            onClick={() => {
              casinoAudio.playOddsClick();
              navigate('/play/mini-games');
            }}
            className="text-xs font-bold text-slate-400 hover:text-[#ffde00] flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>All</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Square / Rounded Rect Live Casino Game Cards Grid with Gold Shade Border */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {POPULAR_LIVE_CASINO.map((game) => (
            <div
              key={game.id}
              onClick={() => {
                casinoAudio.playCasinoFanfare();
                if (game.route) navigate(game.route);
                else navigate('/play/mini-games');
              }}
              className="flex flex-col group cursor-pointer focus:outline-none"
            >
              {/* Square Game Artwork Container */}
              <div className="relative aspect-[157/131] rounded-xl overflow-hidden bg-[#181818] border border-[#2b2b2b] hover:border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)] transition-all">
                <img
                  src={game.image}
                  alt={game.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {/* Hover Play Button Overlay */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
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
      </div>

      {/* 5. SECTION: INSTANT & CRASH GAMES (Square Game Images) */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-black text-white tracking-wide">
            Instant &amp; Crash Games
          </h2>
          <div className="flex items-center gap-3">
            <button
              onClick={onOpenAviator}
              className="text-xs font-bold text-[#ffde00] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Play Aviator Crash</span>
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                casinoAudio.playOddsClick();
                navigate('/play/mini-games');
              }}
              className="text-xs font-bold text-slate-400 hover:text-[#ffde00] flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>All Games</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {INSTANT_CRASH_GAMES.map((game) => (
            <div
              key={game.id}
              onClick={() => {
                if (game.interactive && game.id === 'aviator') {
                  onOpenAviator();
                } else if (game.route) {
                  navigate(game.route);
                }
              }}
              className="flex flex-col group cursor-pointer focus:outline-none"
            >
              <div className="relative aspect-[157/131] rounded-xl overflow-hidden bg-[#181818] border border-[#2b2b2b] hover:border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)] transition-all">
                <img
                  src={game.image}
                  alt={game.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="w-10 h-10 rounded-full bg-[#ffde00] text-black flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </div>
                </div>
              </div>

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
      </div>

    </div>
  );
}
