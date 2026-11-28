import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCricketData } from '../context/CricketDataContext';
import { useCasinoBetting } from '../context/CasinoBettingContext';
import { api } from '../services/api';
import ScoreCardCompact from '../components/common/ScoreCardCompact';
import { isOngoingLiveMatch, deduplicateMatches, isValidMatch } from '../utils/matchFilters';
import { Radio, Calendar, CheckCircle2, Trophy, Newspaper, ArrowRight, ShieldCheck, Flame, Zap, Bell, Sparkles } from 'lucide-react';

export default function HomePage() {
  const { matches, isConnected } = useCricketData();
  const { triggerCasinoIntro } = useCasinoBetting();
  const [seriesList, setSeriesList] = useState([]);
  const [newsList, setNewsList] = useState([]);

  useEffect(() => {
    api.getSeries().then(res => setSeriesList(res?.data || [])).catch(() => {});
    api.getNews().then(res => setNewsList(res?.data || [])).catch(() => {});
  }, []);

  const isMatchUpcoming = (m) => {
    const s = (m.status || m.matchStatus || '').toUpperCase();
    return s === 'UPCOMING' || s === 'SCHEDULED' || s.includes('STARTS');
  };
  const isMatchFinished = (m) => {
    const s = (m.status || m.matchStatus || '').toUpperCase();
    return s === 'COMPLETED' || s === 'FINISHED' || s.includes('WON');
  };

  const liveMatches = deduplicateMatches(matches.filter(isOngoingLiveMatch));
  const upcomingMatches = deduplicateMatches(matches.filter(m => isValidMatch(m) && isMatchUpcoming(m)));
  const finishedMatches = deduplicateMatches(matches.filter(m => isValidMatch(m) && isMatchFinished(m)));

  return (
    <div className="space-y-8 pb-12">
      {/* Hero / Quick Status Banner */}
      <section className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-800 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/20 text-cyan-400 text-xs font-semibold mb-3">
                <Flame className="w-3.5 h-3.5" />
                <span>Real-Time Live Cricket Network</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
                Live Cricket Scores & <span className="text-cyan-400">Match Intelligence</span>
              </h1>
              <p className="text-sm text-navy-200 mt-2 max-w-2xl leading-relaxed">
                Instant ball-by-ball updates, comprehensive scorecards, player milestones, and tournament analytics powered by the LiveStream Browser platform.
              </p>
            </div>

            {/* Quick Engine Status Card */}
            <div className="bg-navy-900/90 border border-navy-700 rounded-xl p-4 sm:min-w-[280px]">
              <div className="flex items-center justify-between text-xs text-navy-300 pb-2 border-b border-navy-800">
                <span className="font-semibold uppercase tracking-wider text-[10px]">Data Stream Status</span>
                <span className={`inline-flex items-center gap-1.5 font-bold ${isConnected ? 'text-emerald-400' : 'text-amber-400'}`}>
                  <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
                  {isConnected ? 'ONLINE (5000)' : 'CONNECTING'}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-navy-300">Monitored Matches</span>
                <span className="font-bold text-white bg-navy-800 px-2 py-0.5 rounded">{liveMatches.length} Live</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs">
                <span className="text-navy-300">Live Active Feeds</span>
                <span className="font-bold text-emerald-400">{liveMatches.length} In Progress</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* CASINO & BETTING ARENA CALLOUT BANNER */}
        <section className="bg-gradient-to-r from-[#170529] via-[#240842] to-[#170529] border-2 border-yellow-500/50 rounded-2xl p-5 sm:p-6 shadow-2xl shadow-purple-950/40 relative overflow-hidden group">
          {/* Subtle gold glow line */}
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-yellow-400 to-transparent" />
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
            <div className="flex items-center gap-4">
              <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-300 flex items-center justify-center text-slate-950 shadow-lg shadow-yellow-500/40 shrink-0 p-3">
                <Bell className="w-7 h-7 animate-bell-ring fill-slate-950" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono font-black uppercase tracking-widest text-yellow-300 bg-yellow-500/20 px-2.5 py-0.5 rounded-full border border-yellow-400/40">
                    🎰 TEST UR LUCK • CASINO &amp; BETTING
                  </span>
                  <span className="text-xs text-red-400 font-black animate-pulse flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-yellow-300" /> LIVE ODDS
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-white">
                  XY Cricket Betting Arena &amp; Jackpots
                </h3>
                <p className="text-xs sm:text-sm text-purple-200/80 mt-0.5">
                  Experience real-time match winner betting, ₹10,000 demo wallet, and Vegas-style excitement. Hit the button to test your luck!
                </p>
              </div>
            </div>

            <button
              onClick={triggerCasinoIntro}
              className="px-6 py-3.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:from-yellow-300 hover:to-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-xl shadow-yellow-500/35 border-2 border-yellow-300 flex items-center justify-center gap-2 transform hover:scale-105 active:scale-95 transition-all self-start md:self-auto shrink-0 animate-gold-glow cursor-pointer"
            >
              <Bell className="w-4 h-4 animate-bell-ring fill-slate-950" />
              <span>BETTING • TEST UR LUCK</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Section 1: LIVE MATCHES */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <h2 className="text-lg font-black text-navy-950 uppercase tracking-wide">
                Live Matches ({liveMatches.length})
              </h2>
            </div>
            <Link
              to="/live"
              className="text-xs font-bold text-cyan-700 hover:text-cyan-800 flex items-center gap-1"
            >
              <span>View All Matches</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {liveMatches.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {liveMatches.map(m => (
                <ScoreCardCompact key={m.matchId} match={m} />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
              <Radio className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-navy-950">No Live Matches In Progress</p>
              <p className="text-xs text-gray-500 mt-1">Check the schedule for upcoming fixtures today.</p>
            </div>
          )}
        </section>

        {/* Section 2: UPCOMING & RECENT SPLIT */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upcoming Matches */}
          <section className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
                <h3 className="text-sm font-bold text-navy-950 uppercase tracking-wide flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-cyan-600" />
                  Upcoming Fixtures
                </h3>
                <Link to="/schedule" className="text-xs text-cyan-700 font-semibold hover:underline">
                  Full Schedule
                </Link>
              </div>

              <div className="space-y-3">
                {upcomingMatches.slice(0, 3).map(m => (
                  <Link
                    key={m.matchId}
                    to={`/match/${m.matchId}?tab=info`}
                    className="block p-3 rounded-lg border border-gray-100 bg-gray-50/50 hover:bg-cyan-50/40 hover:border-cyan-200 transition-all"
                  >
                    <div className="flex items-center justify-between text-[11px] text-gray-400 mb-1">
                      <span>{m.tournament || 'T20 Championship'}</span>
                      <span className="font-semibold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded">
                        {m.matchDate || 'Scheduled'}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-navy-950 flex items-center justify-between">
                      <span>{m.teams?.teamA?.name} vs {m.teams?.teamB?.name}</span>
                      <span className="text-xs text-gray-400 font-normal">{m.venue?.split(',')[0]}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-gray-100 text-right">
              <Link to="/schedule" className="text-xs font-bold text-navy-900 hover:text-cyan-600 inline-flex items-center gap-1">
                <span>Browse {upcomingMatches.length} scheduled matches</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>

          {/* Recent Results */}
          <section className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
                <h3 className="text-sm font-bold text-navy-950 uppercase tracking-wide flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Recent Results
                </h3>
                <Link to="/results" className="text-xs text-cyan-700 font-semibold hover:underline">
                  All Results
                </Link>
              </div>

              <div className="space-y-3">
                {finishedMatches.slice(0, 3).map(m => (
                  <Link
                    key={m.matchId}
                    to={`/match/${m.matchId}?tab=scorecard`}
                    className="block p-3 rounded-lg border border-gray-100 bg-gray-50/50 hover:bg-gray-100/70 hover:border-gray-300 transition-all"
                  >
                    <div className="flex items-center justify-between text-[11px] text-gray-400 mb-1">
                      <span>{m.tournament || 'International Series'}</span>
                      <span className="font-semibold text-emerald-700">COMPLETED</span>
                    </div>
                    <div className="flex items-center justify-between font-bold text-xs text-navy-950">
                      <span>{m.teams?.teamA?.name} ({m.scores?.teamA?.runs || 0}/{m.scores?.teamA?.wickets || 0})</span>
                      <span className="text-gray-400 font-normal">vs</span>
                      <span>{m.teams?.teamB?.name} ({m.scores?.teamB?.runs || 0}/{m.scores?.teamB?.wickets || 0})</span>
                    </div>
                    <div className="text-[11px] text-emerald-700 font-semibold mt-1">
                      {m.result || 'Match Completed'}
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-gray-100 text-right">
              <Link to="/results" className="text-xs font-bold text-navy-900 hover:text-cyan-600 inline-flex items-center gap-1">
                <span>View completed scorecards</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        </div>

        {/* Section 3: FEATURED SERIES & STANDINGS */}
        <section className="bg-gradient-to-br from-navy-950 to-navy-900 rounded-2xl p-6 text-white border border-navy-800 shadow-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-cyan-400 font-bold uppercase tracking-wider">Spotlight Series</span>
                <h3 className="text-xl font-bold text-white">
                  {seriesList[0]?.name || 'ICC World T20 Championship 2026'}
                </h3>
              </div>
            </div>
            <Link
              to="/series"
              className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-navy-950 text-xs font-bold rounded-lg transition-colors inline-flex items-center gap-1.5 self-start md:self-auto"
            >
              <span>Explore Series Hub</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Quick Points Preview */}
          {seriesList[0]?.pointsTable?.length > 0 && (
            <div className="bg-navy-900/80 rounded-xl border border-navy-700/80 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-navy-950 text-navy-300 font-semibold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-2.5 px-4">Rank</th>
                      <th className="py-2.5 px-4">Team</th>
                      <th className="py-2.5 px-3 text-center">Played</th>
                      <th className="py-2.5 px-3 text-center">Won</th>
                      <th className="py-2.5 px-3 text-center">Lost</th>
                      <th className="py-2.5 px-3 text-center">NRR</th>
                      <th className="py-2.5 px-4 text-center font-bold text-cyan-400">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-800/60">
                    {seriesList[0].pointsTable.slice(0, 4).map((row) => (
                      <tr key={row.team} className="hover:bg-navy-800/40">
                        <td className="py-2.5 px-4 font-bold text-cyan-400">{row.rank}</td>
                        <td className="py-2.5 px-4 font-bold text-white">{row.team}</td>
                        <td className="py-2.5 px-3 text-center text-navy-300">{row.played}</td>
                        <td className="py-2.5 px-3 text-center text-emerald-400 font-semibold">{row.won}</td>
                        <td className="py-2.5 px-3 text-center text-rose-400">{row.lost}</td>
                        <td className="py-2.5 px-3 text-center font-mono text-navy-200">{row.nrr}</td>
                        <td className="py-2.5 px-4 text-center font-bold text-white">{row.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Section 4: LATEST CRICKET NEWS */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-navy-950 uppercase tracking-wide flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-cyan-600" />
              Latest Cricket News & Match Reports
            </h2>
            <Link to="/news" className="text-xs font-bold text-cyan-700 hover:text-cyan-800 flex items-center gap-1">
              <span>View All News</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {newsList.slice(0, 4).map(item => (
              <Link
                key={item.id}
                to="/news"
                className="group bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md hover:border-cyan-400 transition-all flex flex-col justify-between"
              >
                {item.image && (
                  <div className="h-36 bg-navy-950 overflow-hidden relative">
                    <img
                      src={item.image}
                      alt={item.headline}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-2 left-2 bg-navy-950/80 backdrop-blur-xs text-cyan-400 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase">
                      {item.category}
                    </span>
                  </div>
                )}
                <div className="p-3.5 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] text-gray-400">{item.date} • {item.source}</span>
                    <h3 className="text-xs font-bold text-navy-950 mt-1 line-clamp-2 group-hover:text-cyan-700 leading-snug">
                      {item.headline}
                    </h3>
                  </div>
                  <span className="text-[11px] text-cyan-700 font-semibold mt-3 inline-flex items-center gap-1 group-hover:underline">
                    Read article <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
