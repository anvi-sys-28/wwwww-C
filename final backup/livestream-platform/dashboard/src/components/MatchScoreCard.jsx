import React from 'react';
import { Badge } from './Badge';
import { Activity, Clock } from 'lucide-react';

export function MatchScoreCard({ match, isHighlighted }) {
  const currentScore = match.currentScore || {};
  const runs = currentScore.runs ?? 0;
  const wickets = currentScore.wickets ?? 0;
  const overs = currentScore.overs || match.currentOvers || '0.0';
  const runRate = currentScore.runRate || 0.0;
  const status = match.matchStatus || 'LIVE';
  const isLive = status.toUpperCase().includes('LIVE');

  return (
    <div
      className={`bg-[#111827] border rounded-xl p-6 transition-all duration-300 shadow-xl relative overflow-hidden ${
        isHighlighted
          ? 'border-cyan-400 ring-2 ring-cyan-500/30 bg-[#162238] scale-[1.01]'
          : 'border-[#1e293b] hover:border-[#2d3e5f]'
      }`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#1e293b]">
        <div>
          <span className="text-xs font-mono text-cyan-400 tracking-wider">ID: {match.externalMatchId}</span>
          <h3 className="text-base font-bold text-white tracking-tight">{match.matchName || 'Cricket Match'}</h3>
        </div>
        <Badge variant={isLive ? 'live' : 'default'}>
          {status}
        </Badge>
      </div>

      {/* Teams Grid */}
      <div className="grid grid-cols-2 gap-4 bg-[#090d16]/70 p-3.5 rounded-lg mb-5 border border-[#1e293b]/60">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">Batting Team</span>
          <span className="text-base font-bold text-white mt-0.5">{match.battingTeam || match.teamA || 'Team A'}</span>
        </div>
        <div className="flex flex-col text-right">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Bowling Team</span>
          <span className="text-base font-bold text-slate-300 mt-0.5">{match.bowlingTeam || match.teamB || 'Team B'}</span>
        </div>
      </div>

      {/* Scoreboard Big Numbers */}
      <div className="flex items-center justify-between bg-[#0a0f1d] border border-[#1e293b] rounded-xl p-4 mb-5">
        <div>
          <span className="text-[11px] font-semibold text-slate-400 block mb-1">SCORE</span>
          <div className={`flex items-baseline font-mono font-extrabold text-4xl text-cyan-400 ${isHighlighted ? 'score-flash' : ''}`}>
            <span>{runs}</span>
            <span className="text-slate-500 text-3xl mx-1">/</span>
            <span>{wickets}</span>
          </div>
        </div>

        <div className="flex gap-6 border-l border-[#1e293b] pl-6">
          <div>
            <span className="text-[11px] font-semibold text-slate-400 block mb-1">OVERS</span>
            <span className="font-mono text-xl font-bold text-white">{overs}</span>
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 block mb-1">RUN RATE</span>
            <span className="font-mono text-xl font-bold text-emerald-400">{Number(runRate).toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Recent Balls / Commentary */}
      {match.recentBalls && match.recentBalls.length > 0 && (
        <div className="mb-4 bg-cyan-950/20 border border-cyan-800/30 rounded-lg p-2.5">
          <span className="text-[10px] font-bold text-cyan-400 block mb-1 uppercase tracking-wider">Latest Action</span>
          <p className="text-xs text-slate-300 italic">
            "{match.recentBalls[match.recentBalls.length - 1]}"
          </p>
        </div>
      )}

      {/* Footer Timestamp */}
      <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-[#1e293b]/50">
        <span className="flex items-center gap-1">
          <Clock size={12} />
          {match.lastUpdated ? new Date(match.lastUpdated).toLocaleTimeString() : 'Recently'}
        </span>
        <span className="flex items-center gap-1 text-slate-400 font-mono text-[11px]">
          <Activity size={12} className="text-cyan-400" />
          Live Synced
        </span>
      </div>
    </div>
  );
}
