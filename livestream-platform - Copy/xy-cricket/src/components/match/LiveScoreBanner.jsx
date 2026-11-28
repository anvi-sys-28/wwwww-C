import React from 'react';

export function LiveScoreBanner({ match, isHighlighted }) {
  const currentScore = match.currentScore || {};
  const runs = currentScore.runs ?? 154;
  const wickets = currentScore.wickets ?? 3;
  const overs = currentScore.overs || match.currentOvers || '16.4';
  const rawRunRate = currentScore.runRate || (runs / (parseFloat(overs) || 16.66) * 6);
  const safeRunRate = !isNaN(parseFloat(rawRunRate)) ? parseFloat(rawRunRate).toFixed(2) : '0.00';
  const target = currentScore.target || 185;
  const isLive = match.matchStatus?.toUpperCase().includes('LIVE');

  const battingTeam = match.battingTeam || match.teamA || 'India';
  const bowlingTeam = match.bowlingTeam || match.teamB || 'Australia';

  return (
    <div className="bg-[#0a192f] border border-[#1b2b48] rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
      {/* Background visual accents */}
      <div className="absolute -right-16 -top-16 w-56 h-56 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Banner Context */}
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#1b2b48] text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-cyan-400 uppercase tracking-wider">{match.tournament || 'ICC Championship'}</span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-300 font-medium">1st Innings</span>
        </div>

        {isLive && (
          <div className="flex items-center gap-1.5 text-rose-400 font-bold text-[11px]">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            <span>REAL-TIME STREAMING</span>
          </div>
        )}
      </div>

      {/* Main Scoreboard Layout */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        {/* Left: Batting Team & Big Primary Score */}
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black tracking-tight text-white">{battingTeam}</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              Batting
            </span>
          </div>

          <div className={`flex items-baseline font-mono font-black tracking-tight text-5xl sm:text-6xl ${isHighlighted ? 'score-updated' : ''}`}>
            <span className="text-[#00c2cb]">{runs}-{wickets}</span>
            <span className="text-[#8fa0b5] text-xl font-normal ml-3">{overs}</span>
          </div>
        </div>

        {/* Right: Metrics Matrix */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#112240] p-4 rounded-xl border border-[#233554]/80">
          <div>
            <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Run Rate</span>
            <span className="font-mono text-xl font-bold text-emerald-400">{safeRunRate}</span>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Projected</span>
            <span className="font-mono text-xl font-bold text-white">{Math.round((parseFloat(safeRunRate) || 0) * 20)}</span>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Bowling Team</span>
            <span className="font-bold text-xs text-slate-200 mt-1 block truncate">{bowlingTeam}</span>
          </div>
        </div>
      </div>

      {/* Status bar */}
      <div className="mt-4 pt-3 border-t border-[#1b2b48] flex items-center justify-between text-xs text-slate-400">
        <div>
          <span>Match Status: </span>
          <span className="font-bold text-white uppercase">{match.matchStatus || 'LIVE'}</span>
        </div>
        <div className="text-[11px] text-slate-500 font-mono">
          Updated: {match.lastUpdated ? new Date(match.lastUpdated).toLocaleTimeString() : 'Just now'}
        </div>
      </div>
    </div>
  );
}

export default LiveScoreBanner;
