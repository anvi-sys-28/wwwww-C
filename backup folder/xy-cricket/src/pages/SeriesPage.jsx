import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { Trophy, Calendar, Users, Award, ChevronRight, BarChart3, TrendingUp } from 'lucide-react';

export default function SeriesPage() {
  const [seriesList, setSeriesList] = useState([]);
  const [selectedSeries, setSelectedSeries] = useState(null);
  const [activeTab, setActiveTab] = useState('points'); // 'points', 'batting', 'bowling'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getSeries()
      .then(res => {
        if (res?.data) {
          setSeriesList(res.data);
          setSelectedSeries(res.data[0]);
        }
      })
      .catch(console.warn)
      .finally(() => setLoading(false));
  }, []);

  const pointsTable = selectedSeries?.pointsTable || [];
  const mostRuns = selectedSeries?.stats?.mostRuns || [];
  const mostWickets = selectedSeries?.stats?.mostWickets || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <h1 className="text-xl font-black text-navy-950 uppercase tracking-wide flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          Cricket Series & Tournaments Hub
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Explore global tournament schedules, group points tables, player statistics, and championship records.
        </p>

        {/* Series Selector Cards */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {seriesList.map((s) => {
            const isSelected = selectedSeries?.id === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSelectedSeries(s)}
                className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'border-cyan-500 bg-navy-950 text-white shadow-md'
                    : 'border-gray-200 bg-gray-50/50 hover:bg-gray-100/70 text-navy-950'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                        isSelected
                          ? 'bg-cyan-500/20 text-cyan-400'
                          : 'bg-navy-100 text-navy-800'
                      }`}
                    >
                      {s.format}
                    </span>
                    <span className={isSelected ? 'text-navy-300' : 'text-gray-400'}>
                      {s.status}
                    </span>
                  </div>
                  <h3 className={`text-sm font-bold line-clamp-1 ${isSelected ? 'text-white' : 'text-navy-950'}`}>
                    {s.name}
                  </h3>
                  <p className={`text-xs mt-1 ${isSelected ? 'text-navy-200' : 'text-gray-500'}`}>
                    {s.dates}
                  </p>
                </div>

                <div className={`mt-3 pt-2 border-t text-[11px] font-semibold flex items-center justify-between ${
                  isSelected ? 'border-navy-800 text-cyan-400' : 'border-gray-200 text-cyan-700'
                }`}>
                  <span>{s.teamsCount} Teams Participating</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Series Detail */}
      {selectedSeries && (
        <div className="space-y-6">
          {/* Sub Navigation */}
          <div className="flex items-center bg-white rounded-xl border border-gray-200 p-1.5 shadow-sm overflow-x-auto">
            <button
              onClick={() => setActiveTab('points')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'points'
                  ? 'bg-navy-900 text-white'
                  : 'text-gray-600 hover:text-navy-900 hover:bg-gray-100'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Points Table</span>
            </button>
            <button
              onClick={() => setActiveTab('batting')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'batting'
                  ? 'bg-navy-900 text-white'
                  : 'text-gray-600 hover:text-navy-900 hover:bg-gray-100'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>Leading Batsmen</span>
            </button>
            <button
              onClick={() => setActiveTab('bowling')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'bowling'
                  ? 'bg-navy-900 text-white'
                  : 'text-gray-600 hover:text-navy-900 hover:bg-gray-100'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Leading Bowlers</span>
            </button>
          </div>

          {/* Points Table View */}
          {activeTab === 'points' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-sm font-bold text-navy-950 uppercase tracking-wide">
                  {selectedSeries.name} – Standings
                </h2>
                <span className="text-xs text-gray-500 font-medium">Standard ICC Points Allocation</span>
              </div>

              {pointsTable.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-navy-900 text-navy-200 font-semibold uppercase tracking-wider text-[11px]">
                      <tr>
                        <th className="py-2.5 px-3 text-center w-12">#</th>
                        <th className="py-2.5 px-4">Team</th>
                        <th className="py-2.5 px-3 text-center">P</th>
                        <th className="py-2.5 px-3 text-center">W</th>
                        <th className="py-2.5 px-3 text-center">L</th>
                        <th className="py-2.5 px-3 text-center">T</th>
                        <th className="py-2.5 px-3 text-center">NRR</th>
                        <th className="py-2.5 px-4 text-center font-bold text-white bg-navy-950">PTS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {pointsTable.map((row, idx) => (
                        <tr key={row.team} className="hover:bg-gray-50 transition-colors">
                          <td className="py-3 px-3 text-center font-bold text-gray-500">{row.rank || idx + 1}</td>
                          <td className="py-3 px-4 font-bold text-navy-950">{row.team}</td>
                          <td className="py-3 px-3 text-center text-gray-700">{row.played}</td>
                          <td className="py-3 px-3 text-center text-emerald-700 font-semibold">{row.won}</td>
                          <td className="py-3 px-3 text-center text-rose-700 font-semibold">{row.lost}</td>
                          <td className="py-3 px-3 text-center text-gray-600">{row.tie}</td>
                          <td className="py-3 px-3 text-center font-mono font-medium">{row.nrr}</td>
                          <td className="py-3 px-4 text-center font-black text-navy-950 bg-gray-50 text-sm">
                            {row.points}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500 text-xs">
                  Points table will be generated when matches commence.
                </div>
              )}
            </div>
          )}

          {/* Batting View */}
          {activeTab === 'batting' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-sm font-bold text-navy-950 uppercase tracking-wide">
                  Top Run Scorers
                </h2>
              </div>
              {mostRuns.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-navy-900 text-navy-200 font-semibold uppercase tracking-wider text-[11px]">
                      <tr>
                        <th className="py-2.5 px-3 text-center w-12">#</th>
                        <th className="py-2.5 px-4">Player</th>
                        <th className="py-2.5 px-3 text-center">Team</th>
                        <th className="py-2.5 px-3 text-center">Mat</th>
                        <th className="py-2.5 px-3 text-center">High</th>
                        <th className="py-2.5 px-3 text-center">Avg</th>
                        <th className="py-2.5 px-3 text-center">SR</th>
                        <th className="py-2.5 px-4 text-center font-bold text-white bg-navy-950">Runs</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {mostRuns.map((r, i) => (
                        <tr key={r.player} className="hover:bg-gray-50">
                          <td className="py-3 px-3 text-center font-bold text-gray-500">{i + 1}</td>
                          <td className="py-3 px-4 font-bold text-navy-950">{r.player}</td>
                          <td className="py-3 px-3 text-center font-semibold text-navy-800">{r.team}</td>
                          <td className="py-3 px-3 text-center">{r.matches}</td>
                          <td className="py-3 px-3 text-center font-mono">{r.high}</td>
                          <td className="py-3 px-3 text-center font-medium">{r.average}</td>
                          <td className="py-3 px-3 text-center text-cyan-800 font-medium">{r.strikeRate}</td>
                          <td className="py-3 px-4 text-center font-black text-navy-950 bg-gray-50 text-sm">{r.runs}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500 text-xs">No batting stats available.</div>
              )}
            </div>
          )}

          {/* Bowling View */}
          {activeTab === 'bowling' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-sm font-bold text-navy-950 uppercase tracking-wide">
                  Top Wicket Takers
                </h2>
              </div>
              {mostWickets.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-navy-900 text-navy-200 font-semibold uppercase tracking-wider text-[11px]">
                      <tr>
                        <th className="py-2.5 px-3 text-center w-12">#</th>
                        <th className="py-2.5 px-4">Bowler</th>
                        <th className="py-2.5 px-3 text-center">Team</th>
                        <th className="py-2.5 px-3 text-center">Overs</th>
                        <th className="py-2.5 px-3 text-center">Econ</th>
                        <th className="py-2.5 px-3 text-center">Best</th>
                        <th className="py-2.5 px-4 text-center font-bold text-white bg-navy-950">Wickets</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {mostWickets.map((b, i) => (
                        <tr key={b.player} className="hover:bg-gray-50">
                          <td className="py-3 px-3 text-center font-bold text-gray-500">{i + 1}</td>
                          <td className="py-3 px-4 font-bold text-navy-950">{b.player}</td>
                          <td className="py-3 px-3 text-center font-semibold text-navy-800">{b.team}</td>
                          <td className="py-3 px-3 text-center">{b.overs}</td>
                          <td className="py-3 px-3 text-center font-medium">{b.economy}</td>
                          <td className="py-3 px-3 text-center font-mono text-rose-700">{b.best}</td>
                          <td className="py-3 px-4 text-center font-black text-rose-700 bg-gray-50 text-sm">{b.wickets}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500 text-xs">No bowling stats available.</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
