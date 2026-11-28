import React, { useState } from 'react';
import {
  ChevronLeft,
  Star,
  Bell,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Radio,
  Flame,
  Award
} from 'lucide-react';
import CountryFlag from '../common/CountryFlag';
import CrexLivePlayerCard from '../match/CrexLivePlayerCard';
import { casinoAudio } from '../../utils/casinoAudio';

const CricketBatIcon = () => (
  <svg className="w-3.5 h-3.5 text-white inline-block shrink-0" viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.5 4.5l-2-2a1.5 1.5 0 00-2.12 0L6.8 11.08l6.12 6.12 8.58-8.58a1.5 1.5 0 000-2.12zM5.38 12.5L3.25 14.63a1 1 0 000 1.41l4.71 4.71a1 1 0 001.41 0l2.13-2.13-6.12-6.12z" />
  </svg>
);

export default function CricketMatchDetailFeed({
  match,
  onBack,
  onSelectOdds,
  selectedBetIds = []
}) {
  const [activeTab, setActiveTab] = useState('Main');
  const [collapsedMarkets, setCollapsedMarkets] = useState({});
  const [isFavorite, setIsFavorite] = useState(false);
  const [isNotify, setIsNotify] = useState(false);

  // Dynamic values with fallbacks matching user reference images
  const teamA = match?.teamA || 'New Zealand A';
  const teamB = match?.teamB || 'India A';
  const seriesName = match?.seriesName || 'National teams. Unofficial Test';
  const status = match?.matchStatus === 'live' ? 'LIVE' : (match?.status || 'Break');
  
  const scoreA = match?.scoreA || `${match?.currentScore?.runs || 36}/${match?.currentScore?.wickets || 2}(${match?.currentScore?.overs || '14.0'})`;
  const scoreB = match?.scoreB || '464/5';
  const targetA = match?.targetA || match?.currentScore?.runs || 36;
  const targetB = match?.targetB || 464;
  const isBattingA = match?.isBattingA !== undefined ? match.isBattingA : true;
  const isBattingB = match?.isBattingB !== undefined ? match.isBattingB : false;

  const currentRuns = match?.currentScore?.runs || targetA;
  const currentWickets = match?.currentScore?.wickets || 0;
  const currentOvers = match?.currentScore?.overs || '0.0';
  let crr = match?.currentScore?.runRate || match?.runRate || 0;
  if ((!crr || crr <= 0) && currentRuns > 0 && currentOvers && currentOvers !== '0.0') {
    const parts = String(currentOvers).split('.');
    const totalBalls = (parseInt(parts[0], 10) || 0) * 6 + (parseInt(parts[1], 10) || 0);
    if (totalBalls > 0) {
      crr = Math.round(((currentRuns / totalBalls) * 6) * 100) / 100;
    }
  }

  // Extract current over and ball for delivery markets
  const parsedOvers = parseFloat(currentOvers) || 67.2;
  const overNumber = Math.floor(parsedOvers) + 1;
  const ballNumber = Math.round((parsedOvers - Math.floor(parsedOvers)) * 10) + 1;

  // Players from playingXI or scorecard
  const batter1 = match?.playingXI?.teamA?.[0] || 'Saud Shakeel';
  const batter2 = match?.playingXI?.teamA?.[1] || 'Muhammad Ghazi Ghori';

  const matchId = match?.externalMatchId || match?._id || 'pk-sl-test-1';

  const toggleMarket = (marketKey) => {
    setCollapsedMarkets((prev) => ({
      ...prev,
      [marketKey]: !prev[marketKey]
    }));
  };

  const handleOddsClick = (outcomeId, selectionLabel, oddsVal, marketName) => {
    casinoAudio.playOddsClick();
    onSelectOdds({
      id: `${matchId}-${outcomeId}`,
      matchId,
      tournament: seriesName,
      eventDate: `Live ${status}, ${teamA} - ${teamB}`,
      selection: `${marketName}: ${selectionLabel}`,
      odds: String(oddsVal)
    });
  };

  const isSelected = (outcomeId) => selectedBetIds.includes(`${matchId}-${outcomeId}`);

  // Odds Button component matching Parimatch styling
  const OddsBox = ({ id, label, odds, marketName, className = '' }) => {
    const selected = isSelected(id);
    return (
      <button
        type="button"
        onClick={() => handleOddsClick(id, label, odds, marketName)}
        className={`p-3 rounded-lg flex items-center justify-between transition-all duration-200 border cursor-pointer select-none active:scale-[0.99] ${
          selected
            ? 'bg-[#ffde00] border-[#ffde00] text-black shadow-[0_0_15px_rgba(255,222,0,0.35)]'
            : 'bg-[#202020] hover:bg-[#282828] border-[#2b2b2b] text-white'
        } ${className}`}
      >
        <span
          className={`text-sm sm:text-base font-black font-mono tracking-tight ${
            selected ? 'text-black' : 'text-[#38bdf8]'
          }`}
        >
          {odds}
        </span>
        <span
          className={`text-[11px] font-bold uppercase tracking-wider ${
            selected ? 'text-neutral-900' : 'text-neutral-400'
          }`}
        >
          {label}
        </span>
      </button>
    );
  };

  // Two-way over/under row
  const OverUnderRow = ({ targetLine, overOdds, underOdds, marketPrefix }) => {
    const overId = `${marketPrefix}-over-${targetLine}`;
    const underId = `${marketPrefix}-under-${targetLine}`;
    const overSel = isSelected(overId);
    const underSel = isSelected(underId);

    return (
      <div className="grid grid-cols-12 gap-2 items-center py-1">
        <button
          type="button"
          onClick={() => handleOddsClick(overId, `Over ${targetLine}`, overOdds, marketPrefix)}
          className={`col-span-5 p-3 rounded-lg flex items-center justify-between border transition-all cursor-pointer ${
            overSel
              ? 'bg-[#ffde00] border-[#ffde00] text-black'
              : 'bg-[#202020] hover:bg-[#282828] border-[#2b2b2b] text-white'
          }`}
        >
          <span className={`text-sm font-black font-mono ${overSel ? 'text-black' : 'text-[#38bdf8]'}`}>
            {overOdds}
          </span>
          <span className={`text-[10px] font-bold ${overSel ? 'text-neutral-900' : 'text-neutral-400'}`}>
            OVER
          </span>
        </button>

        <div className="col-span-2 text-center">
          <span className="text-xs font-mono font-black text-neutral-300 bg-[#141414] px-2.5 py-1 rounded-md border border-[#2b2b2b]">
            {targetLine}
          </span>
        </div>

        <button
          type="button"
          onClick={() => handleOddsClick(underId, `Under ${targetLine}`, underOdds, marketPrefix)}
          className={`col-span-5 p-3 rounded-lg flex items-center justify-between border transition-all cursor-pointer ${
            underSel
              ? 'bg-[#ffde00] border-[#ffde00] text-black'
              : 'bg-[#202020] hover:bg-[#282828] border-[#2b2b2b] text-white'
          }`}
        >
          <span className={`text-[10px] font-bold ${underSel ? 'text-neutral-900' : 'text-neutral-400'}`}>
            UNDER
          </span>
          <span className={`text-sm font-black font-mono ${underSel ? 'text-black' : 'text-[#38bdf8]'}`}>
            {underOdds}
          </span>
        </button>
      </div>
    );
  };

  // Category tabs matching user reference Image 3
  const CATEGORY_TABS = [
    'Main',
    'Sessions',
    'Parlays',
    'Overs',
    'Players',
    'Total',
    'All'
  ];

  return (
    <div className="flex-1 bg-[#0d0d0d] text-white flex flex-col overflow-y-auto no-scrollbar font-sans">
      
      {/* 1. TOP SUB-HEADER: Back Button + Tournament Title + Icons */}
      <div className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 py-2.5 bg-[#141414] border-b border-[#242424] backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-8 h-8 rounded-full bg-[#202020] hover:bg-[#282828] flex items-center justify-center text-neutral-300 hover:text-white transition-all active:scale-95 cursor-pointer shadow-sm border border-[#2b2b2b]"
            title="Return to Cricket Matches"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex flex-col">
            <span className="text-xs font-bold text-neutral-300 truncate max-w-sm sm:max-w-md">
              Cricket / {seriesName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsFavorite(!isFavorite)}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isFavorite ? 'text-amber-400' : 'text-neutral-400 hover:text-white'
            }`}
            title="Add to Favorites"
          >
            <Star className={`w-4 h-4 ${isFavorite ? 'fill-amber-400' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setIsNotify(!isNotify)}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isNotify ? 'text-yellow-400' : 'text-neutral-400 hover:text-white'
            }`}
            title="Notifications"
          >
            <Bell className={`w-4 h-4 ${isNotify ? 'fill-yellow-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. MATCH SCOREBOARD BANNER (Matching Image 3) */}
      <div className="bg-[#161616] border-b border-[#242424] p-4 sm:p-6 select-none relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute right-0 top-0 w-72 h-32 bg-amber-500/5 blur-3xl pointer-events-none" />

        {/* Top small mode switcher pills [ 2:0 ] [ 🏟️ ] */}
        <div className="flex items-center justify-center gap-2 mb-3">
          <button
            type="button"
            className="px-2.5 py-1 rounded bg-[#202020] border border-[#2b2b2b] text-[11px] font-mono font-bold text-neutral-300 flex items-center gap-1 hover:text-white"
          >
            <span>2:0</span>
          </button>
          <button
            type="button"
            className="px-2.5 py-1 rounded bg-[#202020] border border-[#2b2b2b] text-[11px] text-neutral-300 flex items-center gap-1 hover:text-white"
          >
            <svg className="w-3.5 h-3.5 text-neutral-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="2" width="20" height="20" rx="3" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        </div>

        <div className="flex items-center justify-between max-w-3xl mx-auto">
          {/* Team 1 with High-Resolution Flag */}
          <div className="flex flex-col items-center gap-2 w-32 sm:w-44 text-center">
            <CountryFlag
              team={teamA}
              size="lg"
              className="rounded-lg shadow-xl hover:scale-105 transition-transform"
            />
            <span className="text-xs sm:text-sm font-black text-white tracking-wide">
              {teamA}
            </span>
          </div>

          {/* Center Score & Overs Display */}
          <div className="flex flex-col items-center">
            <span className="text-amber-500 text-[11px] font-black uppercase tracking-widest flex items-center gap-1.5 mb-1">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
              {status}
            </span>

            <div className="flex items-center gap-2 text-2xl sm:text-4xl font-black font-mono tracking-tight text-white drop-shadow">
              {isBattingA && <CricketBatIcon />}
              <span>{targetA}:{targetB}</span>
              {isBattingB ? <CricketBatIcon /> : <span className="text-slate-500 leading-none text-base">•</span>}
            </div>

            <div className="text-[12px] font-mono text-amber-500/90 font-bold mt-1">
              {scoreA}:{scoreB}
            </div>

            <div className="text-[10px] font-mono text-neutral-400 mt-0.5">
              CRR: {crr}
            </div>
          </div>

          {/* Team 2 with High-Resolution Flag */}
          <div className="flex flex-col items-center gap-2 w-32 sm:w-44 text-center">
            <CountryFlag
              team={teamB}
              size="lg"
              className="rounded-lg shadow-xl hover:scale-105 transition-transform"
            />
            <span className="text-xs sm:text-sm font-black text-white tracking-wide">
              {teamB}
            </span>
          </div>
        </div>

        {/* Detailed Innings Breakdown strip matching Image 3 */}
        <div className="mt-5 pt-3 border-t border-neutral-800/80 max-w-xl mx-auto font-mono text-xs text-neutral-300">
          <div className="flex items-center justify-between text-[11px] text-neutral-400 pb-1.5 uppercase tracking-wider">
            <span className="text-amber-400 font-bold">{status}</span>
            <div className="flex items-center gap-8 pr-2">
              <span>1</span>
              <span>T</span>
            </div>
          </div>

          {/* Team A row */}
          <div className="flex items-center justify-between py-1 border-b border-neutral-800/40">
            <div className="flex items-center gap-2 min-w-0 pr-2">
              <CountryFlag team={teamA} size="xs" />
              <span className="font-bold text-white truncate">{teamA}</span>
            </div>
            <div className="flex items-center gap-8 shrink-0 pr-2">
              <div className="flex items-center gap-1.5 text-slate-200">
                {isBattingA && <CricketBatIcon />}
                <span>{scoreA}</span>
              </div>
              <span className="font-bold text-red-500 w-6 text-right">{targetA}</span>
            </div>
          </div>

          {/* Team B row */}
          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-2 min-w-0 pr-2">
              <CountryFlag team={teamB} size="xs" />
              <span className="font-bold text-white truncate">{teamB}</span>
            </div>
            <div className="flex items-center gap-8 shrink-0 pr-2">
              <div className="flex items-center gap-1.5 text-slate-200">
                {isBattingB ? <CricketBatIcon /> : <span className="text-slate-500 leading-none">•</span>}
                <span>{scoreB}</span>
              </div>
              <span className="font-bold text-red-500 w-6 text-right">{targetB}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. CATEGORY TABS STRIP (Main, Sessions, Parlays, Overs, Players, Total, All) */}
      <div className="sticky top-11 z-10 bg-[#141414] border-b border-[#242424] px-4 flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar py-2">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === tab
                ? 'bg-[#222222] text-[#ffde00] border border-[#ffde00]/60 shadow-sm'
                : 'text-neutral-400 hover:text-white hover:bg-[#1c1c1c]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* 4. CREX CARTOON LIVE BATSMEN & BOWLER WIDGET & MARKETS LIST */}
      <div className="p-4 sm:p-6 space-y-4 max-w-5xl mx-auto w-full">

        {/* CREX-style Cartoon Current Batsmen & Bowlers Mimicking Widget */}
        <CrexLivePlayerCard match={match} />

        {/* MARKET 1: Winner (2-way) */}
        {(activeTab === 'All' || activeTab === 'Main' || activeTab === 'Match') && (
          <div className="bg-[#161616] border border-[#262626] rounded-xl overflow-hidden shadow-md">
            <div
              onClick={() => toggleMarket('winner')}
              className="px-4 py-3 bg-[#1c1c1c] flex items-center justify-between cursor-pointer border-b border-[#262626]"
            >
              <span className="text-xs sm:text-sm font-black text-white tracking-wide">
                Winner
              </span>
              <div className="flex items-center gap-2 text-neutral-400">
                <HelpCircle className="w-3.5 h-3.5" />
                {collapsedMarkets['winner'] ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </div>
            </div>

            {!collapsedMarkets['winner'] && (
              <div className="p-3 sm:p-4 grid grid-cols-2 gap-3">
                <OddsBox id="win-1" label={teamA} odds="1.45" marketName="Winner" />
                <OddsBox id="win-2" label={teamB} odds="2.48" marketName="Winner" />
              </div>
            )}
          </div>
        )}

        {/* MARKET 2: Match result (3-way) */}
        {(activeTab === 'All' || activeTab === 'Main' || activeTab === 'Match') && (
          <div className="bg-[#161616] border border-[#262626] rounded-xl overflow-hidden shadow-md">
            <div
              onClick={() => toggleMarket('match-result')}
              className="px-4 py-3 bg-[#1c1c1c] flex items-center justify-between cursor-pointer border-b border-[#262626]"
            >
              <span className="text-xs sm:text-sm font-black text-white tracking-wide">
                Match result
              </span>
              <div className="flex items-center gap-2 text-neutral-400">
                <HelpCircle className="w-3.5 h-3.5" />
                {collapsedMarkets['match-result'] ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </div>
            </div>

            {!collapsedMarkets['match-result'] && (
              <div className="p-3 sm:p-4 grid grid-cols-3 gap-2 sm:gap-3">
                <OddsBox id="res-1" label={teamA} odds="3.21" marketName="Match result" />
                <OddsBox id="res-draw" label="DRAW" odds="1.58" marketName="Match result" />
                <OddsBox id="res-2" label={teamB} odds="5.63" marketName="Match result" />
              </div>
            )}
          </div>
        )}

        {/* MARKET 3: Exact runs off delivery (e.g. Delivery 3, Over #68) (Image 5) */}
        {(activeTab === 'All' || activeTab === 'Main' || activeTab === 'Overs' || activeTab === 'Sessions') && (
          <div className="bg-[#161616] border border-[#262626] rounded-xl overflow-hidden shadow-md">
            <div
              onClick={() => toggleMarket('exact-runs')}
              className="px-4 py-3 bg-[#1c1c1c] flex items-center justify-between cursor-pointer border-b border-[#262626]"
            >
              <span className="text-xs sm:text-sm font-black text-white tracking-wide">
                {teamA}. Exact runs off delivery {ballNumber}. Innings #1.Over #{overNumber}
              </span>
              <div className="flex items-center gap-2 text-neutral-400">
                <HelpCircle className="w-3.5 h-3.5" />
                {collapsedMarkets['exact-runs'] ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </div>
            </div>

            {!collapsedMarkets['exact-runs'] && (
              <div className="p-3 sm:p-4 grid grid-cols-2 gap-3">
                <OddsBox id="exact-0" label="0 RUN(-S)" odds="1.27" marketName={`Exact runs d${ballNumber} o${overNumber}`} />
                <OddsBox id="exact-1" label="1 RUN(-S)" odds="4.42" marketName={`Exact runs d${ballNumber} o${overNumber}`} />
                <OddsBox id="exact-2" label="2 RUN(-S)" odds="15.20" marketName={`Exact runs d${ballNumber} o${overNumber}`} />
                <OddsBox id="exact-3" label="3 RUN(-S)" odds="73.51" marketName={`Exact runs d${ballNumber} o${overNumber}`} />
                <OddsBox id="exact-4" label="4 RUN(-S)" odds="14.71" marketName={`Exact runs d${ballNumber} o${overNumber}`} />
                <OddsBox id="exact-5" label="5 AND MORE RUNS" odds="78.41" marketName={`Exact runs d${ballNumber} o${overNumber}`} />
              </div>
            )}
          </div>
        )}

        {/* MARKET 4: Runs total in delivery (Over/Under) (Image 1) */}
        {(activeTab === 'All' || activeTab === 'Overs' || activeTab === 'Total') && (
          <div className="bg-[#161616] border border-[#262626] rounded-xl overflow-hidden shadow-md">
            <div
              onClick={() => toggleMarket('delivery-overunder')}
              className="px-4 py-3 bg-[#1c1c1c] flex items-center justify-between cursor-pointer border-b border-[#262626]"
            >
              <span className="text-xs sm:text-sm font-black text-white tracking-wide">
                {teamA} runs total in delivery {ballNumber}. Innings #1.Over #{overNumber}
              </span>
              <div className="flex items-center gap-2 text-neutral-400">
                <HelpCircle className="w-3.5 h-3.5" />
                {collapsedMarkets['delivery-overunder'] ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </div>
            </div>

            {!collapsedMarkets['delivery-overunder'] && (
              <div className="p-3 sm:p-4 space-y-2">
                <div className="grid grid-cols-12 text-[10px] font-black uppercase text-neutral-400 px-2 pb-1">
                  <span className="col-span-5">Over</span>
                  <span className="col-span-2 text-center">Line</span>
                  <span className="col-span-5 text-right">Under</span>
                </div>
                <OverUnderRow targetLine="0.5" overOdds="2.92" underOdds="1.32" marketPrefix={`Runs-d${ballNumber}-o${overNumber}`} />
                <OverUnderRow targetLine="1.5" overOdds="6.10" underOdds="1.07" marketPrefix={`Runs-d${ballNumber}-o${overNumber}`} />
                <OverUnderRow targetLine="3.5" overOdds="8.32" underOdds="1.02" marketPrefix={`Runs-d${ballNumber}-o${overNumber}`} />
              </div>
            )}
          </div>
        )}

        {/* MARKET 5: Team Total runs. Innings #1 (Over/Under) (Image 1) */}
        {(activeTab === 'All' || activeTab === 'Total' || activeTab === 'Sessions') && (
          <div className="bg-[#161616] border border-[#262626] rounded-xl overflow-hidden shadow-md">
            <div
              onClick={() => toggleMarket('team-total')}
              className="px-4 py-3 bg-[#1c1c1c] flex items-center justify-between cursor-pointer border-b border-[#262626]"
            >
              <span className="text-xs sm:text-sm font-black text-white tracking-wide">
                {teamA} total runs. Innings #1
              </span>
              <div className="flex items-center gap-2 text-neutral-400">
                <HelpCircle className="w-3.5 h-3.5" />
                {collapsedMarkets['team-total'] ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </div>
            </div>

            {!collapsedMarkets['team-total'] && (
              <div className="p-3 sm:p-4 space-y-2">
                <div className="grid grid-cols-12 text-[10px] font-black uppercase text-neutral-400 px-2 pb-1">
                  <span className="col-span-5">Over</span>
                  <span className="col-span-2 text-center">Line</span>
                  <span className="col-span-5 text-right">Under</span>
                </div>
                <OverUnderRow targetLine="378.5" overOdds="1.36" underOdds="2.77" marketPrefix={`${teamA}-Total`} />
                <OverUnderRow targetLine="398.5" overOdds="1.54" underOdds="2.21" marketPrefix={`${teamA}-Total`} />
                <OverUnderRow targetLine="418.5" overOdds="1.82" underOdds="1.82" marketPrefix={`${teamA}-Total`} />
                <OverUnderRow targetLine="438.5" overOdds="2.21" underOdds="1.54" marketPrefix={`${teamA}-Total`} />
                <OverUnderRow targetLine="458.5" overOdds="2.77" underOdds="1.36" marketPrefix={`${teamA}-Total`} />
              </div>
            )}
          </div>
        )}

        {/* MARKET 6: Total runs of the first X overs (Image 2) */}
        {(activeTab === 'All' || activeTab === 'Overs' || activeTab === 'Sessions') && (
          <div className="bg-[#161616] border border-[#262626] rounded-xl overflow-hidden shadow-md">
            <div
              onClick={() => toggleMarket('overs-total')}
              className="px-4 py-3 bg-[#1c1c1c] flex items-center justify-between cursor-pointer border-b border-[#262626]"
            >
              <span className="text-xs sm:text-sm font-black text-white tracking-wide">
                {teamA} total runs of the first 70/75/80 overs. Innings #1
              </span>
              <div className="flex items-center gap-2 text-neutral-400">
                <HelpCircle className="w-3.5 h-3.5" />
                {collapsedMarkets['overs-total'] ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </div>
            </div>

            {!collapsedMarkets['overs-total'] && (
              <div className="p-3 sm:p-4 space-y-2">
                <div className="grid grid-cols-12 text-[10px] font-black uppercase text-neutral-400 px-2 pb-1">
                  <span className="col-span-5">Over</span>
                  <span className="col-span-2 text-center">First Overs Line</span>
                  <span className="col-span-5 text-right">Under</span>
                </div>
                <OverUnderRow targetLine="289.5 (70 ov)" overOdds="1.83" underOdds="1.81" marketPrefix={`${teamA}-70ov`} />
                <OverUnderRow targetLine="306.5 (75 ov)" overOdds="1.82" underOdds="1.82" marketPrefix={`${teamA}-75ov`} />
                <OverUnderRow targetLine="323.5 (80 ov)" overOdds="1.82" underOdds="1.82" marketPrefix={`${teamA}-80ov`} />
              </div>
            )}
          </div>
        )}

        {/* MARKET 7: Runs total Even/Odd (Image 2 & 3) */}
        {(activeTab === 'All' || activeTab === 'Overs' || activeTab === 'Sessions') && (
          <div className="bg-[#161616] border border-[#262626] rounded-xl overflow-hidden shadow-md">
            <div
              onClick={() => toggleMarket('even-odd')}
              className="px-4 py-3 bg-[#1c1c1c] flex items-center justify-between cursor-pointer border-b border-[#262626]"
            >
              <span className="text-xs sm:text-sm font-black text-white tracking-wide">
                {teamA} Runs total of first 70/75/80 overs. Even/Odd. Innings #1
              </span>
              <div className="flex items-center gap-2 text-neutral-400">
                <HelpCircle className="w-3.5 h-3.5" />
                {collapsedMarkets['even-odd'] ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </div>
            </div>

            {!collapsedMarkets['even-odd'] && (
              <div className="p-3 sm:p-4 space-y-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-neutral-400">First 70 overs Even/Odd:</span>
                  <div className="grid grid-cols-2 gap-3">
                    <OddsBox id="70ov-even" label="EVEN" odds="1.82" marketName="70 ov Even/Odd" />
                    <OddsBox id="70ov-odd" label="ODD" odds="1.82" marketName="70 ov Even/Odd" />
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-neutral-400">First 75 overs Even/Odd:</span>
                  <div className="grid grid-cols-2 gap-3">
                    <OddsBox id="75ov-even" label="EVEN" odds="1.82" marketName="75 ov Even/Odd" />
                    <OddsBox id="75ov-odd" label="ODD" odds="1.82" marketName="75 ov Even/Odd" />
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-neutral-400">First 80 overs Even/Odd:</span>
                  <div className="grid grid-cols-2 gap-3">
                    <OddsBox id="80ov-even" label="EVEN" odds="1.82" marketName="80 ov Even/Odd" />
                    <OddsBox id="80ov-odd" label="ODD" odds="1.82" marketName="80 ov Even/Odd" />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MARKET 8: Dismissal Method (2-way & 6-way) (Image 3) */}
        {(activeTab === 'All' || activeTab === 'Players' || activeTab === 'Sessions') && (
          <div className="bg-[#161616] border border-[#262626] rounded-xl overflow-hidden shadow-md">
            <div
              onClick={() => toggleMarket('dismissal')}
              className="px-4 py-3 bg-[#1c1c1c] flex items-center justify-between cursor-pointer border-b border-[#262626]"
            >
              <span className="text-xs sm:text-sm font-black text-white tracking-wide">
                {teamA} Dismissal #{currentWickets + 1} method (Innings #1)
              </span>
              <div className="flex items-center gap-2 text-neutral-400">
                <HelpCircle className="w-3.5 h-3.5" />
                {collapsedMarkets['dismissal'] ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </div>
            </div>

            {!collapsedMarkets['dismissal'] && (
              <div className="p-3 sm:p-4 space-y-4">
                {/* 2-Way Betting */}
                <div>
                  <span className="text-[11px] font-bold text-neutral-400 block mb-1.5">2-Way Betting:</span>
                  <div className="grid grid-cols-2 gap-3">
                    <OddsBox id="dism-caught" label="CAUGHT" odds="1.34" marketName="Dismissal Method 2-way" />
                    <OddsBox id="dism-notcaught" label="NOT CAUGHT" odds="2.69" marketName="Dismissal Method 2-way" />
                  </div>
                </div>

                {/* 6-Way Betting */}
                <div>
                  <span className="text-[11px] font-bold text-neutral-400 block mb-1.5">6-Way Betting:</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    <OddsBox id="dism-6-caught" label="CAUGHT" odds="1.34" marketName="Dismissal Method 6-way" />
                    <OddsBox id="dism-6-bowled" label="BOWLED" odds="5.46" marketName="Dismissal Method 6-way" />
                    <OddsBox id="dism-6-lbw" label="LBW" odds="5.17" marketName="Dismissal Method 6-way" />
                    <OddsBox id="dism-6-runout" label="RUN OUT" odds="25.55" marketName="Dismissal Method 6-way" />
                    <OddsBox id="dism-6-stumped" label="STUMPED" odds="58.95" marketName="Dismissal Method 6-way" />
                    <OddsBox id="dism-6-other" label="OTHER" odds="88.43" marketName="Dismissal Method 6-way" />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MARKET 9: Individual Total Runs (Image 4) */}
        {(activeTab === 'All' || activeTab === 'Players') && (
          <div className="bg-[#161616] border border-[#262626] rounded-xl overflow-hidden shadow-md">
            <div
              onClick={() => toggleMarket('player-runs')}
              className="px-4 py-3 bg-[#1c1c1c] flex items-center justify-between cursor-pointer border-b border-[#262626]"
            >
              <span className="text-xs sm:text-sm font-black text-white tracking-wide">
                Individual total runs. Innings #1
              </span>
              <div className="flex items-center gap-2 text-neutral-400">
                <HelpCircle className="w-3.5 h-3.5" />
                {collapsedMarkets['player-runs'] ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </div>
            </div>

            {!collapsedMarkets['player-runs'] && (
              <div className="p-3 sm:p-4 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{batter1}</span>
                    <span className="text-[10px] text-amber-400 font-mono font-bold">Line 93.5</span>
                  </div>
                  <OverUnderRow targetLine="93.5" overOdds="1.80" underOdds="1.80" marketPrefix={`${batter1}-Runs`} />
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <OddsBox id={`${batter1}-even`} label="EVEN" odds="1.86" marketName={`${batter1} Runs Even/Odd`} />
                    <OddsBox id={`${batter1}-odd`} label="ODD" odds="1.82" marketName={`${batter1} Runs Even/Odd`} />
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-neutral-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{batter2}</span>
                    <span className="text-[10px] text-amber-400 font-mono font-bold">Line 20.5</span>
                  </div>
                  <OverUnderRow targetLine="20.5" overOdds="1.80" underOdds="1.80" marketPrefix={`${batter2}-Runs`} />
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <OddsBox id={`${batter2}-even`} label="EVEN" odds="1.89" marketName={`${batter2} Runs Even/Odd`} />
                    <OddsBox id={`${batter2}-odd`} label="ODD" odds="1.79" marketName={`${batter2} Runs Even/Odd`} />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MARKET 10: Partnership Best Result (Image 4) */}
        {(activeTab === 'All' || activeTab === 'Main' || activeTab === 'Match') && (
          <div className="bg-[#161616] border border-[#262626] rounded-xl overflow-hidden shadow-md">
            <div
              onClick={() => toggleMarket('partnership')}
              className="px-4 py-3 bg-[#1c1c1c] flex items-center justify-between cursor-pointer border-b border-[#262626]"
            >
              <span className="text-xs sm:text-sm font-black text-white tracking-wide">
                The best result of the first partnership
              </span>
              <div className="flex items-center gap-2 text-neutral-400">
                <HelpCircle className="w-3.5 h-3.5" />
                {collapsedMarkets['partnership'] ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </div>
            </div>

            {!collapsedMarkets['partnership'] && (
              <div className="p-3 sm:p-4 grid grid-cols-3 gap-2 sm:gap-3">
                <OddsBox id="part-1" label={teamA} odds="1.09" marketName="Best 1st Partnership" />
                <OddsBox id="part-draw" label="DRAW" odds="158.01" marketName="Best 1st Partnership" />
                <OddsBox id="part-2" label={teamB} odds="5.22" marketName="Best 1st Partnership" />
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
