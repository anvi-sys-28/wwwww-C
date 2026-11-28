import React from 'react';

/**
 * MatchHeader - Precise CREX-style Live Match Header & Score Banner
 * Perfectly matches the design:
 * - Top Subtitle (e.g. "Rocks Vs WAR, 64th T20, CSA T20 2026 Live")
 * - Left Scoreboard: Crest Badge, Team Name, Bright Cyan Score "135-5", Slate Overs "19.4"
 * - Prominent Center Indicator: Giant pale lemon/gold event "1" (or "4", "6", "W", "Innings Break")
 * - Right Meta: "CRR : 6.86", Amber Toss "Rocks opt to Bat"
 * - Sub-Navigation Tabs: "Match info" | "Live" (Active Cyan Bar) | "Scorecard" | "Points Table" | "News"
 */
export function MatchHeader({
  match,
  activeTab = 'live',
  onTabChange,
  isHighlighted = false
}) {
  if (!match) return null;

  const battingTeam = match.battingTeam || match.teamA || 'Rocks';
  const bowlingTeam = match.bowlingTeam || match.teamB || 'WAR';

  // Subtitle / Tournament context
  const subtitle = match.matchName || `${battingTeam} Vs ${bowlingTeam}, ${match.format || '64th T20'}, ${match.tournament || 'CSA T20 2026 Live'}`;

  // Current score calculations
  const scoreObj = match.currentScore || {};
  const runs = scoreObj.runs ?? match.runs ?? 0;
  const wickets = scoreObj.wickets ?? match.wickets ?? 0;
  const overs = scoreObj.overs || match.currentOvers || match.overs || '0.0';

  const rawRunRate = scoreObj.runRate ?? match.runRate;
  let safeRunRate = '0.00';
  const parsedRR = parseFloat(rawRunRate);
  if (!isNaN(parsedRR) && parsedRR > 0) {
    safeRunRate = parsedRR.toFixed(2);
  } else if (runs > 0 && overs && overs !== '0.0') {
    const parts = String(overs).split('.');
    const balls = (parseInt(parts[0], 10) || 0) * 6 + (parseInt(parts[1], 10) || 0);
    if (balls > 0) {
      safeRunRate = ((runs / balls) * 6).toFixed(2);
    }
  }

  // Special Text / Central Prominent Callout (e.g. "4", "1", "W", "0", "Innings Break", "Third Umpire")
  let specialText = match.specialText !== undefined && match.specialText !== null && match.specialText !== ''
    ? String(match.specialText)
    : (match.ballEvent !== undefined && match.ballEvent !== null && match.ballEvent !== ''
        ? String(match.ballEvent)
        : '');
  if (!specialText) {
    if (match.ballByBall && match.ballByBall.length > 0) {
      specialText = String(match.ballByBall[match.ballByBall.length - 1].event || '');
    } else if (match.recentBalls && match.recentBalls.length > 0) {
      specialText = String(match.recentBalls[match.recentBalls.length - 1] || '');
    }
  }

  // Situation / Toss / Match Status text formatting
  let tossText = '';
  if (typeof match.toss === 'string' && match.toss.trim()) {
    tossText = match.toss.trim();
  } else if (typeof match.toss === 'object' && match.toss) {
    const winner = match.toss.winner || battingTeam;
    const decision = match.toss.decision ? (match.toss.decision.toLowerCase().includes('bowl') ? 'opt to Bowl' : 'opt to Bat') : 'opt to Bat';
    tossText = `${winner} ${decision}`;
  } else if (match.specialText && match.specialText !== 'In progress' && match.specialText.length > 4) {
    tossText = match.specialText;
  } else {
    tossText = `${battingTeam} in play`;
  }

  // Navigation Sub-Tabs matching exact CREX layout
  const tabs = [
    { id: 'info', label: 'Match info' },
    { id: 'live', label: 'Live' },
    { id: 'scorecard', label: 'Scorecard' },
    { id: 'discussions', label: 'Discussions' },
    { id: 'stats', label: 'Series Stats' },
    { id: 'news', label: 'News' }
  ];

  return (
    <div className="w-full bg-[#0b1728] border border-[#16263f] rounded-2xl shadow-2xl overflow-hidden font-sans select-none">
      {/* Top Header: Subtitle */}
      <div className="px-6 pt-5 pb-2">
        <h1 className="text-[13px] sm:text-sm font-normal text-[#8fa0b5] tracking-wide m-0">
          {subtitle}
        </h1>
      </div>

      {/* Main Scoreboard Row */}
      <div className="px-6 py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative">
        {/* LEFT: Team Logo Crest, Team Name, and Vibrant Cyan Score */}
        <div className="flex items-center gap-4 min-w-[260px]">
          {/* Team Crest / Logo Badge */}
          <div className="w-12 h-12 flex-shrink-0 flex items-center justify-center">
            {match.teamLogo ? (
              <img
                src={match.teamLogo}
                alt={battingTeam}
                className="w-12 h-12 object-contain filter drop-shadow-md"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}
            <div
              className={`w-12 h-12 rounded-xl bg-gradient-to-br from-[#f59e0b] via-[#d97706] to-[#78350f] p-[2px] shadow-lg ${
                match.teamLogo ? 'hidden' : 'flex'
              } items-center justify-center`}
            >
              <div className="w-full h-full bg-[#0b1728] rounded-[10px] flex flex-col items-center justify-center text-center p-1 border border-yellow-500/30">
                <span className="text-[9px] font-black uppercase tracking-tighter text-[#fbbf24] leading-none">BOLAND</span>
                <span className="text-[11px] font-black text-white leading-none mt-0.5">
                  {battingTeam.slice(0, 3).toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          {/* Batting Team & Big Score */}
          <div className="flex flex-col">
            <span className="text-xl sm:text-2xl font-bold text-white tracking-normal leading-tight">
              {battingTeam}
            </span>
            <div className={`flex items-baseline mt-1 ${isHighlighted ? 'score-updated' : ''}`}>
              <span className="text-3xl sm:text-4xl font-black text-[#00c2cb] tracking-tight">
                {runs}-{wickets}
              </span>
              <span className="text-base sm:text-lg font-normal text-[#8fa0b5] ml-2.5">
                {overs}
              </span>
            </div>
          </div>
        </div>

        {/* CENTER: Prominent Pale Lemon Gold Indicator (Special Text: e.g. "4", "1", "W", "Ball", "Over", "Innings Break") */}
        <div className="flex flex-1 items-center justify-center px-4 min-h-[56px]">
          {specialText ? (
            <div
              className={`text-[#fef08a] tracking-tight text-center drop-shadow-sm select-none transition-all duration-200 ${
                specialText.length <= 3
                  ? 'text-4xl sm:text-5xl md:text-6xl font-black'
                  : 'text-xl sm:text-2xl md:text-3xl lg:text-4xl font-extrabold tracking-normal'
              }`}
            >
              {specialText}
            </div>
          ) : null}
        </div>

        {/* RIGHT: CRR & Toss Situation */}
        <div className="flex flex-col md:items-end justify-center text-left md:text-right min-w-[200px]">
          <div className="text-sm sm:text-[15px] font-normal text-[#8fa0b5] tracking-wide">
            CRR : <span className="font-medium text-[#c5d3e8]">{safeRunRate}</span>
          </div>
          <div className="text-sm sm:text-[15px] font-semibold text-[#f59e0b] tracking-wide mt-1.5">
            {tossText}
          </div>
        </div>
      </div>

      {/* SUB-TABS NAVIGATION STRIP */}
      <div className="px-6 pt-2 border-b border-[#16263f]">
        <div className="flex items-center gap-8 sm:gap-10 overflow-x-auto scrollbar-none">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange && onTabChange(tab.id)}
                className={`pb-3 text-sm transition-all whitespace-nowrap cursor-pointer relative ${
                  isActive
                    ? 'text-white font-bold border-b-2 border-[#00c2cb]'
                    : 'text-[#8fa0b5] hover:text-white font-medium border-b-2 border-transparent'
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default MatchHeader;
