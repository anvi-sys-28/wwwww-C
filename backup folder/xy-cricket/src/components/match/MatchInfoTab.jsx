import React from 'react';
import { Trophy, Calendar, MapPin, Users, Award, Shield } from 'lucide-react';

export function MatchInfoTab({ match }) {
  if (!match) return null;
  const playingXI = match?.playingXI || {
    teamA: [
      'Rohit Sharma (c)', 'Virat Kohli', 'Suryakumar Yadav', 'Sanju Samson (wk)',
      'Hardik Pandya', 'Rinku Singh', 'Axar Patel', 'Ravindra Jadeja',
      'Kuldeep Yadav', 'Jasprit Bumrah', 'Arshdeep Singh'
    ],
    teamB: [
      'Travis Head', 'David Warner', 'Mitchell Marsh (c)', 'Glenn Maxwell',
      'Marcus Stoinis', 'Tim David', 'Matthew Wade (wk)', 'Pat Cummins',
      'Mitchell Starc', 'Adam Zampa', 'Josh Hazlewood'
    ]
  };

  const umpires = match.umpires || ['Richard Illingworth', 'Rod Tucker'];
  const referee = match.referee || 'Javagal Srinath';
  const teamA = match.battingTeam || match.teamA || 'India';
  const teamB = match.bowlingTeam || match.teamB || 'Australia';

  return (
    <div className="space-y-6">
      {/* Overview Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
          <Trophy size={16} className="text-cyan-600" />
          <span>Match Overview & Information</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="flex justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500 font-medium">Match</span>
            <span className="font-bold text-slate-900">{match.matchName || `${teamA} vs ${teamB}`}</span>
          </div>

          <div className="flex justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500 font-medium">Tournament</span>
            <span className="font-bold text-slate-900">{match.tournament || 'ICC World Championship'}</span>
          </div>

          <div className="flex justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500 font-medium">Series</span>
            <span className="font-medium text-slate-800">{match.seriesName || 'ICC Championship 2026'}</span>
          </div>

          <div className="flex justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500 font-medium">Format</span>
            <span className="font-mono font-bold text-cyan-700">{match.format || 'T20I'}</span>
          </div>

          <div className="flex justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500 font-medium">Venue</span>
            <span className="font-medium text-slate-900">{match.venue || 'Melbourne Cricket Ground'}</span>
          </div>

          <div className="flex justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500 font-medium">Date & Time</span>
            <span className="font-mono text-slate-800">
              {match.matchDate ? new Date(match.matchDate).toLocaleDateString() : 'Today'}
            </span>
          </div>

          <div className="flex justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500 font-medium">Toss</span>
            <span className="font-semibold text-slate-800">
              {match.toss?.winner ? `${match.toss.winner} (${match.toss.decision})` : `${teamA} won toss & elected to bat`}
            </span>
          </div>

          <div className="flex justify-between py-2 border-b border-slate-100">
            <span className="text-slate-500 font-medium">Match Status</span>
            <span className="font-black text-rose-600 uppercase">{match.matchStatus || 'LIVE'}</span>
          </div>

          {match.result && (
            <div className="md:col-span-2 flex justify-between py-2 bg-slate-50 px-3 rounded-lg">
              <span className="text-slate-500 font-bold">Result</span>
              <span className="font-bold text-slate-900">{match.result}</span>
            </div>
          )}
        </div>
      </div>

      {/* Match Officials */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
          <Shield size={16} className="text-cyan-600" />
          <span>Match Officials</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">On-Field Umpire</span>
            <span className="font-bold text-slate-800 mt-1 block">{umpires[0] || 'Richard Illingworth'}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">On-Field Umpire</span>
            <span className="font-bold text-slate-800 mt-1 block">{umpires[1] || 'Rod Tucker'}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">Match Referee</span>
            <span className="font-bold text-slate-800 mt-1 block">{referee}</span>
          </div>
        </div>
      </div>

      {/* Playing XI */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
          <Users size={16} className="text-cyan-600" />
          <span>Playing XI</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Team A */}
          <div>
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-cyan-100">
              <span className="font-bold text-sm text-cyan-800">{teamA}</span>
              <span className="text-[10px] font-mono text-cyan-600 uppercase font-semibold">Confirmed XI</span>
            </div>
            <ul className="divide-y divide-slate-100 text-xs">
              {(playingXI.teamA || []).map((player, idx) => (
                <li key={idx} className="py-2 flex items-center justify-between text-slate-700">
                  <span className="font-medium">{player}</span>
                  <span className="font-mono text-slate-400 text-[11px]">#{idx + 1}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Team B */}
          <div>
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200">
              <span className="font-bold text-sm text-slate-800">{teamB}</span>
              <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">Confirmed XI</span>
            </div>
            <ul className="divide-y divide-slate-100 text-xs">
              {(playingXI.teamB || []).map((player, idx) => (
                <li key={idx} className="py-2 flex items-center justify-between text-slate-700">
                  <span className="font-medium">{player}</span>
                  <span className="font-mono text-slate-400 text-[11px]">#{idx + 1}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MatchInfoTab;
