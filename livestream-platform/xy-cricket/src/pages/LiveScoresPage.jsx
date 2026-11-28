import React, { useState } from 'react';
import { useCricketData } from '../context/CricketDataContext';
import ScoreCardCompact from '../components/common/ScoreCardCompact';
import { isOngoingLiveMatch, deduplicateMatches, isValidMatch } from '../utils/matchFilters';
import { Radio, Filter, RefreshCw } from 'lucide-react';

export default function LiveScoresPage() {
  const { matches, isConnected, refreshMatches } = useCricketData();
  const [statusFilter, setStatusFilter] = useState('LIVE'); // 'LIVE', 'ALL', 'UPCOMING', 'FINISHED'
  const [formatFilter, setFormatFilter] = useState('ALL'); // 'ALL', 'T20', 'ODI', 'TEST'

  const isMatchUpcoming = (m) => {
    const s = (m.status || m.matchStatus || '').toUpperCase();
    return s === 'UPCOMING' || s === 'SCHEDULED' || s.includes('STARTS');
  };
  const isMatchFinished = (m) => {
    const s = (m.status || m.matchStatus || '').toUpperCase();
    return s === 'COMPLETED' || s === 'FINISHED' || s.includes('WON');
  };

  const uniqueMatches = deduplicateMatches(matches.filter(isValidMatch));
  const liveCount = uniqueMatches.filter(isOngoingLiveMatch).length;

  const filteredMatches = uniqueMatches.filter(m => {
    if (statusFilter === 'LIVE' && !isOngoingLiveMatch(m)) return false;
    if (statusFilter === 'UPCOMING' && !isMatchUpcoming(m)) return false;
    if (statusFilter === 'FINISHED' && !isMatchFinished(m)) return false;

    if (formatFilter !== 'ALL' && m.format !== formatFilter) return false;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <h1 className="text-xl font-black text-navy-950 uppercase tracking-wide">
              Live Scores & Match Center
            </h1>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Real-time score updates, current batsman & bowler tallies, run rates, and ball feeds.
          </p>
        </div>

        <button
          onClick={refreshMatches}
          className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-navy-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors self-start md:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5 text-navy-700" />
          <span>Refresh Scores</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
        {/* Status filters */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'ALL', label: `All (${uniqueMatches.length})` },
            { id: 'LIVE', label: `Live (${liveCount})`, isLive: true },
            { id: 'UPCOMING', label: 'Upcoming' },
            { id: 'FINISHED', label: 'Finished' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                statusFilter === tab.id
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'text-gray-600 hover:text-navy-900 hover:bg-gray-100'
              }`}
            >
              {tab.isLive && liveCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              )}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Format filters */}
        <div className="flex items-center gap-1 text-xs">
          <span className="text-gray-400 font-semibold uppercase text-[10px] mr-1">Format:</span>
          {['ALL', 'T20', 'ODI', 'Test'].map(fmt => (
            <button
              key={fmt}
              onClick={() => setFormatFilter(fmt)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                formatFilter === fmt
                  ? 'bg-cyan-500 text-navy-950 font-bold'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>
      </div>

      {/* Matches Grid */}
      {filteredMatches.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMatches.map(m => (
            <ScoreCardCompact key={m.matchId} match={m} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Filter className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-navy-950">No matches found</h3>
          <p className="text-xs text-gray-500 mt-1">Try resetting the status or format filters above.</p>
        </div>
      )}
    </div>
  );
}
