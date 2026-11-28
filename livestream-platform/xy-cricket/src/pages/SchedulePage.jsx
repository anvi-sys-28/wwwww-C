import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCricketData } from '../context/CricketDataContext';
import { Calendar, Clock, MapPin, Trophy, ArrowRight, Search } from 'lucide-react';

export default function SchedulePage() {
  const { matches } = useCricketData();
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('ALL'); // 'ALL', 'T20', 'ODI', 'Test'

  // Filter matches that are scheduled or upcoming
  const scheduledList = matches.filter(m => {
    const matchSearch =
      m.teams?.teamA?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.teams?.teamB?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.tournament?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.venue?.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchSearch) return false;
    if (category !== 'ALL' && m.format !== category) return false;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <h1 className="text-xl font-black text-navy-950 uppercase tracking-wide flex items-center gap-2">
          <Calendar className="w-5 h-5 text-cyan-600" />
          Cricket Match Schedule & Fixtures
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Upcoming international, league, and tournament match timetables.
        </p>

        {/* Search & Filter */}
        <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search team, tournament, or venue..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-1">
            {['ALL', 'T20', 'ODI', 'Test'].map(cat => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                  category === cat
                    ? 'bg-navy-900 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Schedule Items */}
      <div className="space-y-4">
        {scheduledList.length > 0 ? (
          scheduledList.map((m) => (
            <div
              key={m.matchId}
              className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <span className="font-bold text-navy-900 bg-gray-100 px-2 py-0.5 rounded">
                    {m.format || 'T20'}
                  </span>
                  <span>•</span>
                  <span className="font-semibold text-cyan-800">{m.tournament || 'ICC Championship'}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-gray-600">
                    <MapPin className="w-3 h-3" />
                    {m.venue || 'International Ground'}
                  </span>
                </div>

                <div className="text-base font-black text-navy-950 flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-navy-100 text-navy-800 font-black text-[10px] flex items-center justify-center">
                      {(m.teams?.teamA?.shortName || m.teams?.teamA?.name?.slice(0, 3) || 'T1').toUpperCase()}
                    </span>
                    <span>{m.teams?.teamA?.name}</span>
                  </div>
                  <span className="text-xs text-gray-400 font-normal">vs</span>
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-navy-100 text-navy-800 font-black text-[10px] flex items-center justify-center">
                      {(m.teams?.teamB?.shortName || m.teams?.teamB?.name?.slice(0, 3) || 'T2').toUpperCase()}
                    </span>
                    <span>{m.teams?.teamB?.name}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-gray-500">
                  <span className="flex items-center gap-1 font-semibold text-navy-800">
                    <Clock className="w-3.5 h-3.5 text-cyan-600" />
                    {m.matchDate || 'Scheduled for Today'}
                  </span>
                  <span>•</span>
                  <span className="text-emerald-700 font-medium">Toss scheduled 30m prior to start</span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 self-start md:self-auto">
                <Link
                  to={`/match/${m.matchId}?tab=info`}
                  className="px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1.5"
                >
                  <span>Match Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to={`/match/${m.matchId}?tab=discussions`}
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-navy-800 rounded-lg text-xs font-bold transition-colors"
                >
                  Fan Preview
                </Link>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <Calendar className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-navy-950">No scheduled fixtures match your search</h3>
            <p className="text-xs text-gray-500 mt-1">Try another search keyword or clear format filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}
