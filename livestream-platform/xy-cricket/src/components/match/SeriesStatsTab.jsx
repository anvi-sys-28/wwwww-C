import React, { useState, useEffect } from 'react';
import { Trophy, Award, TrendingUp, Users, ShieldAlert, BarChart3 } from 'lucide-react';
import { api } from '../../services/api';

export default function SeriesStatsTab({ match }) {
  const [seriesData, setSeriesData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState('points'); // 'points', 'batting', 'bowling'

  useEffect(() => {
    let mounted = true;
    async function loadSeries() {
      try {
        const res = await api.getSeries();
        if (mounted && res && res.data && res.data.length > 0) {
          // match by tournament or take first
          const found = res.data.find(s => 
            s.name?.toLowerCase().includes((match?.tournament || '').toLowerCase()) ||
            s.id === match?.seriesId
          ) || res.data[0];
          setSeriesData(found);
        }
      } catch (e) {
        console.warn('Failed to load series stats:', e);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadSeries();
    return () => { mounted = false; };
  }, [match]);

  const pointsTable = seriesData?.pointsTable || [];
  const mostRuns = seriesData?.stats?.mostRuns || [];
  const mostWickets = seriesData?.stats?.mostWickets || [];
  const teamRecords = seriesData?.stats?.teamRecords || {
    highestTotal: 'India 218/4 vs England',
    lowestTotal: 'Pakistan 112/10 vs South Africa',
    bestBowling: 'Jasprit Bumrah (IND) 4/14 vs Australia'
  };

  return (
    <div className="space-y-6">
      {/* Series Header Card */}
      <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-800 text-white rounded-xl p-5 border border-navy-700 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-400/30 flex items-center justify-center text-cyan-400">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-cyan-400 font-semibold">Tournament Standings & Records</div>
            <h2 className="text-xl font-bold text-white">{seriesData?.name || match?.tournament || 'ICC World T20 Championship 2026'}</h2>
            <div className="text-xs text-navy-300 mt-0.5">Format: {seriesData?.format || match?.format || 'T20'} • {seriesData?.dates || 'Nov 2026'}</div>
          </div>
        </div>

        {/* Sub-tab Pills */}
        <div className="flex items-center bg-navy-900/80 p-1 rounded-lg border border-navy-700 self-start md:self-auto text-xs font-medium">
          <button
            onClick={() => setSubTab('points')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              subTab === 'points' ? 'bg-cyan-500 text-navy-950 font-bold shadow' : 'text-navy-300 hover:text-white'
            }`}
          >
            Points Table
          </button>
          <button
            onClick={() => setSubTab('batting')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              subTab === 'batting' ? 'bg-cyan-500 text-navy-950 font-bold shadow' : 'text-navy-300 hover:text-white'
            }`}
          >
            Top Batsmen
          </button>
          <button
            onClick={() => setSubTab('bowling')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              subTab === 'bowling' ? 'bg-cyan-500 text-navy-950 font-bold shadow' : 'text-navy-300 hover:text-white'
            }`}
          >
            Top Bowlers
          </button>
        </div>
      </div>

      {/* Sub-Tab 1: Points Table */}
      {subTab === 'points' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy-900 uppercase tracking-wide flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cyan-600" />
              Group Stage Points Table
            </h3>
            <span className="text-xs text-gray-500 font-medium">Top 2 qualify for Final</span>
          </div>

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
                {pointsTable.map((row, idx) => {
                  const isTopTwo = idx < 2;
                  const isCurrentMatchTeam =
                    row.team.toLowerCase().includes((match?.teams?.teamA?.name || '').toLowerCase()) ||
                    row.team.toLowerCase().includes((match?.teams?.teamB?.name || '').toLowerCase());

                  return (
                    <tr
                      key={row.rank || idx}
                      className={`transition-colors ${
                        isCurrentMatchTeam ? 'bg-cyan-50/60 font-semibold' : 'hover:bg-gray-50'
                      }`}
                    >
                      <td className="py-3 px-3 text-center font-bold">
                        <span
                          className={`inline-block w-5 h-5 rounded-full leading-5 text-center text-[10px] ${
                            isTopTwo ? 'bg-emerald-100 text-emerald-800 font-bold' : 'text-gray-500'
                          }`}
                        >
                          {row.rank}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-navy-950 flex items-center gap-2">
                        <span>{row.team}</span>
                        {isCurrentMatchTeam && (
                          <span className="text-[10px] bg-cyan-100 text-cyan-800 px-1.5 py-0.5 rounded font-medium">
                            Playing Now
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center text-gray-700">{row.played}</td>
                      <td className="py-3 px-3 text-center text-emerald-700 font-semibold">{row.won}</td>
                      <td className="py-3 px-3 text-center text-rose-700 font-semibold">{row.lost}</td>
                      <td className="py-3 px-3 text-center text-gray-600">{row.tie}</td>
                      <td className={`py-3 px-3 text-center font-mono font-medium ${row.nrr.startsWith('+') ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {row.nrr}
                      </td>
                      <td className="py-3 px-4 text-center font-black text-navy-950 bg-gray-50/80 text-sm">
                        {row.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-gray-50/70 border-t border-gray-100 text-[11px] text-gray-500 flex flex-wrap gap-4 items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
              <span>Green position: Direct Semifinal qualification</span>
            </div>
            <span>Tie breaker: 1. Points, 2. Wins, 3. Net Run Rate (NRR)</span>
          </div>
        </div>
      )}

      {/* Sub-Tab 2: Top Batsmen */}
      {subTab === 'batting' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy-900 uppercase tracking-wide flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-500" />
              Tournament Leading Run Scorers
            </h3>
            <span className="text-xs text-gray-500 font-medium">Orange Cap contenders</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-navy-900 text-navy-200 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-2.5 px-3 text-center w-12">#</th>
                  <th className="py-2.5 px-4">Batsman</th>
                  <th className="py-2.5 px-3 text-center">Team</th>
                  <th className="py-2.5 px-3 text-center">Innings</th>
                  <th className="py-2.5 px-3 text-center">High</th>
                  <th className="py-2.5 px-3 text-center">Average</th>
                  <th className="py-2.5 px-3 text-center">SR</th>
                  <th className="py-2.5 px-4 text-center font-bold text-white bg-navy-950">Runs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {mostRuns.map((p, idx) => (
                  <tr key={p.player || idx} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-3 text-center font-bold text-gray-500">{idx + 1}</td>
                    <td className="py-3 px-4 font-bold text-navy-950">{p.player}</td>
                    <td className="py-3 px-3 text-center font-semibold text-navy-800">{p.team}</td>
                    <td className="py-3 px-3 text-center text-gray-700">{p.matches}</td>
                    <td className="py-3 px-3 text-center font-mono text-gray-700">{p.high}</td>
                    <td className="py-3 px-3 text-center font-medium text-gray-800">{p.average}</td>
                    <td className="py-3 px-3 text-center font-medium text-cyan-800">{p.strikeRate}</td>
                    <td className="py-3 px-4 text-center font-black text-navy-950 bg-gray-50 text-sm">
                      {p.runs}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-Tab 3: Top Bowlers */}
      {subTab === 'bowling' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy-900 uppercase tracking-wide flex items-center gap-2">
              <Award className="w-4 h-4 text-purple-500" />
              Tournament Leading Wicket Takers
            </h3>
            <span className="text-xs text-gray-500 font-medium">Purple Cap contenders</span>
          </div>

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
                {mostWickets.map((b, idx) => (
                  <tr key={b.player || idx} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-3 text-center font-bold text-gray-500">{idx + 1}</td>
                    <td className="py-3 px-4 font-bold text-navy-950">{b.player}</td>
                    <td className="py-3 px-3 text-center font-semibold text-navy-800">{b.team}</td>
                    <td className="py-3 px-3 text-center text-gray-700">{b.overs}</td>
                    <td className="py-3 px-3 text-center font-medium text-gray-800">{b.economy}</td>
                    <td className="py-3 px-3 text-center font-mono font-medium text-rose-700">{b.best}</td>
                    <td className="py-3 px-4 text-center font-black text-rose-700 bg-gray-50 text-sm">
                      {b.wickets}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Series Records Card */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <h4 className="text-sm font-bold text-navy-900 uppercase tracking-wide mb-3 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-500" />
          Series Milestones & Records
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="text-[11px] text-gray-500 uppercase tracking-wider font-semibold">Highest Team Total</div>
            <div className="text-sm font-bold text-navy-950 mt-1">{teamRecords.highestTotal}</div>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="text-[11px] text-gray-500 uppercase tracking-wider font-semibold">Lowest Team Total</div>
            <div className="text-sm font-bold text-navy-950 mt-1">{teamRecords.lowestTotal}</div>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="text-[11px] text-gray-500 uppercase tracking-wider font-semibold">Best Bowling Spell</div>
            <div className="text-sm font-bold text-rose-700 mt-1">{teamRecords.bestBowling}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
