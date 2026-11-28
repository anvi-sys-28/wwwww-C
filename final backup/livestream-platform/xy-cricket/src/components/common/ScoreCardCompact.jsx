import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight } from 'lucide-react';
import CountryFlag from './CountryFlag';

export function ScoreCardCompact({ match, isHighlighted }) {
  if (!match) return null;

  const matchId = match.matchId || match.externalMatchId || match._id || 'match-cricket-2026-001';
  const rawStatus = (match.status || match.matchStatus || '').toUpperCase();
  const isLive = rawStatus === 'LIVE' || rawStatus.includes('PROGRESS');
  const isCompleted = rawStatus === 'COMPLETED' || rawStatus === 'FINISHED';

  let teamAName = match.teams?.teamA?.name || match.battingTeam || match.teamA || 'India';
  let teamBName = match.teams?.teamB?.name || match.bowlingTeam || match.teamB || 'Australia';

  // Smart fallback: extract real team names from matchName if generic
  if ((teamAName === 'Team A' || teamBName === 'Team B' || !teamAName || !teamBName) && match.matchName) {
    const rawClean = match.matchName.split('|')[0].replace(/\s*-\s*CREX/i, '').trim();
    const vsParts = rawClean.split(/\s+vs\s+/i);
    if (vsParts.length === 2) {
      const matchA = vsParts[0].trim().match(/^([A-Za-z0-9\s&-]+?)(?:\s+\d+[\/-]\d+|\s*$)/);
      const matchB = vsParts[1].trim().match(/^([A-Za-z0-9\s&-]+?)(?:\s+\d+[\/-]\d+|\s+\d+(?:st|nd|rd|th)?-|\s*$)/);
      if (matchA && matchA[1] && (teamAName === 'Team A' || !teamAName)) {
        teamAName = matchA[1].trim();
      }
      if (matchB && matchB[1] && (teamBName === 'Team B' || !teamBName)) {
        teamBName = matchB[1].trim();
      }
    }
  }

  const teamAShort = match.teams?.teamA?.shortName || teamAName.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase();
  const teamBShort = match.teams?.teamB?.shortName || teamBName.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase();

  const scoreA = match.scores?.teamA || match.currentScore || {};
  const scoreB = match.scores?.teamB || {};

  const runsA = scoreA.runs ?? match.scorecard?.runs ?? 0;
  const wicketsA = scoreA.wickets ?? match.scorecard?.wickets ?? 0;
  const oversA = scoreA.overs || match.currentOvers || match.scorecard?.overs || '0.0';

  const runsB = scoreB.runs;
  const wicketsB = scoreB.wickets;
  const oversB = scoreB.overs;

  return (
    <Link
      to={`/match/${matchId}`}
      className={`block bg-white rounded-xl border transition-all duration-300 hover:shadow-lg relative overflow-hidden group ${
        isHighlighted
          ? 'border-cyan-500 ring-2 ring-cyan-400/40 shadow-cyan-500/10 scale-[1.01]'
          : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      {/* Top Meta Bar */}
      <div className="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-2 text-gray-500 font-semibold truncate max-w-[70%]">
          <span className="font-mono text-cyan-600 font-bold">{match.format || 'T20'}</span>
          <span>•</span>
          <span className="truncate">{match.tournament || match.seriesName || 'ICC Championship'}</span>
        </div>

        {/* Status Badge */}
        {isLive ? (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-50 text-rose-600 border border-rose-200 animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
            LIVE
          </span>
        ) : isCompleted ? (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-600">
            COMPLETED
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-cyan-50 text-cyan-700">
            UPCOMING
          </span>
        )}
      </div>

      {/* Main Card Body */}
      <div className="p-4 space-y-3">
        {/* Team 1 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <CountryFlag team={teamAName} size="sm" className="rounded shadow-sm" />
            <span className={`text-sm truncate ${isLive ? 'text-navy-950 font-black' : 'text-gray-800 font-bold'}`}>
              {teamAName}
            </span>
          </div>

          <div className="text-right shrink-0">
            {isLive ? (
              <span className={`font-mono text-base font-extrabold text-[#00c2cb] ${isHighlighted ? 'score-updated' : ''}`}>
                {runsA}-{wicketsA} <span className="text-xs font-normal text-gray-500">{oversA}</span>
              </span>
            ) : isCompleted ? (
              <span className="font-mono text-sm font-bold text-gray-700">
                {runsA}-{wicketsA} <span className="text-xs font-normal text-gray-400">({oversA})</span>
              </span>
            ) : (
              <span className="text-xs text-gray-400 font-medium">Yet to bat</span>
            )}
          </div>
        </div>

        {/* Team 2 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <CountryFlag team={teamBName} size="sm" className="rounded shadow-sm" />
            <span className="text-sm font-bold text-gray-800 truncate">
              {teamBName}
            </span>
          </div>

          <div className="text-right shrink-0">
            {isCompleted && runsB !== undefined ? (
              <span className="font-mono text-sm font-bold text-gray-700">
                {runsB}/{wicketsB || 0} <span className="text-xs font-normal text-gray-400">({oversB || '20.0'})</span>
              </span>
            ) : match.scoreB ? (
              <span className="font-mono text-sm font-bold text-gray-700">
                {match.scoreB}
              </span>
            ) : (
              <span className="text-xs text-gray-400 font-medium">
                {isLive ? 'Bowling' : 'Yet to bat'}
              </span>
            )}
          </div>
        </div>

        {/* Status / Commentary Snippet */}
        <div className="pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs">
          <span className="text-gray-600 font-medium truncate max-w-[80%] flex items-center gap-1.5">
            {match.specialText && isLive && (
              <span className="font-bold text-[#d97706] bg-amber-50 px-1.5 py-0.5 rounded text-[10px]">
                {match.specialText}
              </span>
            )}
            <span>
              {match.result || (isLive ? (match.toss && typeof match.toss === 'string' ? match.toss : `${teamAName} are batting`) : `Starts at ${match.matchDate || 'Scheduled time'}`)}
            </span>
          </span>
          <span className="text-cyan-600 font-bold group-hover:translate-x-0.5 transition-transform">
            <ArrowRight size={14} />
          </span>
        </div>
      </div>

      {/* Footer Venue */}
      <div className="bg-gray-50/70 px-4 py-2 border-t border-gray-100 flex items-center gap-1.5 text-[11px] text-gray-500">
        <MapPin size={12} className="text-gray-400" />
        <span className="truncate">{match.venue || 'Melbourne Cricket Ground, Australia'}</span>
      </div>
    </Link>
  );
}

export default ScoreCardCompact;
