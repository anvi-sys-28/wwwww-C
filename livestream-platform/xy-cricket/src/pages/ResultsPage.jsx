import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCricketData } from '../context/CricketDataContext';
import { CheckCircle2, Award, Calendar, FileSpreadsheet, ArrowRight, Search } from 'lucide-react';

export default function ResultsPage() {
  const { matches } = useCricketData();
  const [searchTerm, setSearchTerm] = useState('');

  // Include matches that are COMPLETED or has a result
  const resultsList = matches.filter(m => {
    const isFinished = m.status === 'COMPLETED' || m.status === 'FINISHED' || Boolean(m.result);
    if (!isFinished) return false;

    const term = searchTerm.toLowerCase();
    return (
      m.teams?.teamA?.name?.toLowerCase().includes(term) ||
      m.teams?.teamB?.name?.toLowerCase().includes(term) ||
      m.tournament?.toLowerCase().includes(term) ||
      m.venue?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-navy-950 uppercase tracking-wide flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Match Results & Completed Scorecards
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Official match summaries, winning margins, player awards, and full historical scorecards.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search team or tournament..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-white"
          />
        </div>
      </div>

      {/* Results List */}
      <div className="space-y-4">
        {resultsList.length > 0 ? (
          resultsList.map((m) => {
            const teamA = m.teams?.teamA || { name: 'Team A' };
            const teamB = m.teams?.teamB || { name: 'Team B' };
            const scoreA = m.scores?.teamA || {};
            const scoreB = m.scores?.teamB || {};

            return (
              <div
                key={m.matchId}
                className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <span className="font-bold text-navy-800 bg-gray-100 px-2 py-0.5 rounded">
                      {m.format || 'T20'}
                    </span>
                    <span>•</span>
                    <span className="font-medium text-navy-700">{m.tournament || 'ICC Championship'}</span>
                    <span>•</span>
                    <span>{m.matchDate || 'Recently Completed'}</span>
                    <span>•</span>
                    <span>{m.venue}</span>
                  </div>

                  {/* Team Scores Line */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                      <span className="font-bold text-sm text-navy-950">{teamA.name}</span>
                      <span className="font-mono font-bold text-sm text-navy-950">
                        {scoreA.runs ?? 0}/{scoreA.wickets ?? 0}{' '}
                        <span className="text-xs text-gray-400 font-normal">({scoreA.overs ?? 0} ov)</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                      <span className="font-bold text-sm text-navy-950">{teamB.name}</span>
                      <span className="font-mono font-bold text-sm text-navy-950">
                        {scoreB.runs ?? 0}/{scoreB.wickets ?? 0}{' '}
                        <span className="text-xs text-gray-400 font-normal">({scoreB.overs ?? 0} ov)</span>
                      </span>
                    </div>
                  </div>

                  {/* Result & Player Award */}
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                      {m.result || 'Match Completed'}
                    </span>
                    <span className="text-gray-500 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-amber-500" />
                      Player of the Match: <strong className="text-navy-900 font-semibold">Virat Kohli</strong> (82* off 53)
                    </span>
                  </div>
                </div>

                {/* Scorecard CTA */}
                <div className="flex items-center gap-2 self-start md:self-auto">
                  <Link
                    to={`/match/${m.matchId}?tab=scorecard`}
                    className="px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1.5"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Full Scorecard</span>
                  </Link>
                  <Link
                    to={`/match/${m.matchId}?tab=live`}
                    className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-navy-800 rounded-lg text-xs font-bold transition-colors"
                  >
                    Ball By Ball
                  </Link>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <CheckCircle2 className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-navy-950">No completed matches found</h3>
            <p className="text-xs text-gray-500 mt-1">Live matches will appear here once the final ball is bowled.</p>
          </div>
        )}
      </div>
    </div>
  );
}
