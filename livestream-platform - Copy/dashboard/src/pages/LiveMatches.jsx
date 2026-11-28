import React, { useState } from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { MatchScoreCard } from '../components/MatchScoreCard';
import { Trophy, Filter } from 'lucide-react';

export function LiveMatches() {
  const { matches, lastUpdatedMatchId } = useLiveData();
  const [filter, setFilter] = useState('ALL');

  const filteredMatches = matches.filter(m => {
    if (filter === 'ALL') return true;
    if (filter === 'LIVE') return m.matchStatus?.toUpperCase().includes('LIVE');
    if (filter === 'COMPLETED') return m.matchStatus?.toUpperCase().includes('COMPLETED');
    return true;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fadeIn">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Trophy className="text-cyan-400" />
            Live Cricket Matches
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time scorecards auto-updating via Socket.IO without page refreshes.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 bg-[#111827] border border-[#1e293b] p-1.5 rounded-xl text-xs font-semibold">
          <Filter size={14} className="text-slate-500 ml-2 mr-1" />
          {['ALL', 'LIVE', 'COMPLETED'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                filter === f
                  ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Matches Grid */}
      {filteredMatches.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredMatches.map((match) => (
            <MatchScoreCard
              key={match.externalMatchId}
              match={match}
              isHighlighted={lastUpdatedMatchId === match.externalMatchId}
            />
          ))}
        </div>
      ) : (
        <div className="bg-[#111827] border border-[#1e293b] rounded-2xl p-12 text-center text-slate-400">
          <Trophy size={40} className="mx-auto mb-3 text-slate-600" />
          <h3 className="text-lg font-bold text-white mb-1">No Matches Found</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Currently no cricket matches match the selected filter. Open a match page in the desktop browser to start streaming live scores!
          </p>
        </div>
      )}
    </div>
  );
}
