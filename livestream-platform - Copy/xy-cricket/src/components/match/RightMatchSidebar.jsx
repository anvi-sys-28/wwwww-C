import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Calendar, MapPin, ArrowRight, TrendingUp, Users } from 'lucide-react';

export function RightMatchSidebar({ match, allMatches }) {
  if (!match) return null;
  const currentMatchId = match?.externalMatchId || match?.matchId;
  const otherMatches = (allMatches || []).filter(m => (m.externalMatchId || m.matchId) !== currentMatchId).slice(0, 2);

  return (
    <div className="space-y-6">
      {/* 1. Match Quick Info */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
          <Trophy size={14} className="text-cyan-600" />
          <span>Match Facts</span>
        </h3>

        <div className="space-y-2.5 text-xs text-slate-600">
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-400">Tournament</span>
            <span className="font-bold text-slate-800 text-right">{match.tournament || 'ICC Championship'}</span>
          </div>

          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-400">Format</span>
            <span className="font-mono font-bold text-slate-800">{match.format || 'T20I'}</span>
          </div>

          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-400">Venue</span>
            <span className="font-medium text-slate-800 text-right truncate max-w-[60%]">{match.venue || 'Melbourne'}</span>
          </div>

          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-400">Toss</span>
            <span className="font-medium text-slate-800 text-right">
              {typeof match.toss === 'object' && match.toss
                ? `${match.toss.winner || match.battingTeam || 'Batting Team'} (${match.toss.decision || 'opted to bat'})`
                : (match.toss || 'Toss completed')}
            </span>
          </div>

          <div className="flex justify-between py-1">
            <span className="text-slate-400">Series Context</span>
            <span className="font-medium text-slate-800 text-right">Super 8s - Match 4</span>
          </div>
        </div>
      </div>

      {/* 2. Tournament Context / Mini Standings */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <TrendingUp size={14} className="text-cyan-600" />
            <span>Group A Standings</span>
          </h3>
          <Link to="/series" className="text-[11px] font-bold text-cyan-600 hover:underline">
            Full Table
          </Link>
        </div>

        <div className="overflow-x-auto text-[11px]">
          <table className="w-full text-left">
            <thead className="text-slate-400 border-b border-slate-100 font-semibold">
              <tr>
                <th className="py-1">Team</th>
                <th className="py-1 text-center">P</th>
                <th className="py-1 text-center">W</th>
                <th className="py-1 text-right">PTS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              <tr className="bg-cyan-50/40">
                <td className="py-1.5 font-bold text-slate-900">🇮🇳 India</td>
                <td className="py-1.5 text-center text-slate-600">4</td>
                <td className="py-1.5 text-center text-slate-600">3</td>
                <td className="py-1.5 text-right font-bold text-cyan-700">6</td>
              </tr>
              <tr>
                <td className="py-1.5 font-bold text-slate-900">🇦🇺 Australia</td>
                <td className="py-1.5 text-center text-slate-600">4</td>
                <td className="py-1.5 text-center text-slate-600">3</td>
                <td className="py-1.5 text-right font-bold text-cyan-700">6</td>
              </tr>
              <tr>
                <td className="py-1.5 text-slate-700">🇿🇦 South Africa</td>
                <td className="py-1.5 text-center text-slate-600">4</td>
                <td className="py-1.5 text-center text-slate-600">2</td>
                <td className="py-1.5 text-right font-bold text-slate-700">4</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Related / Other Matches */}
      {otherMatches.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
            Other Matches
          </h3>
          <div className="space-y-3">
            {otherMatches.map((m) => (
              <Link
                key={m.externalMatchId}
                to={`/match/${m.externalMatchId}`}
                className="block p-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors"
              >
                <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-1">
                  <span>{m.format || 'T20I'}</span>
                  <span className="uppercase text-cyan-700 font-bold">{m.matchStatus || 'UPCOMING'}</span>
                </div>
                <div className="font-bold text-xs text-slate-900">
                  {m.teamA} vs {m.teamB}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {m.result || (m.currentScore?.runs ? `${m.currentScore.runs}/${m.currentScore.wickets}` : 'Match scheduled')}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default RightMatchSidebar;
