import React from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { StatCard } from '../components/StatCard';
import { MatchScoreCard } from '../components/MatchScoreCard';
import {
  Radio,
  Eye,
  Trophy,
  Zap,
  Server,
  Clock,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

export function Overview() {
  const { overview, matches, lastUpdatedMatchId, socketStatus, events } = useLiveData();

  const isBackendHealthy = socketStatus === 'connected';

  return (
    <div className="space-y-8 animate-fadeIn max-w-7xl mx-auto">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-black text-white tracking-tight">System Overview</h1>
        <p className="text-sm text-slate-400 mt-1">
          Real-time metrics, active sources, and live match data synchronization status.
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Connected Sources"
          value={overview.connectedSourcesCount}
          subtitle="Desktop browsers & feeds"
          icon={Radio}
          color="cyan"
        />
        <StatCard
          title="Active Sessions"
          value={overview.activeMonitoringSessionsCount}
          subtitle="DOM & CDP inspectors active"
          icon={Eye}
          color="emerald"
        />
        <StatCard
          title="Monitored Matches"
          value={matches.length}
          subtitle="Real-time score tracking"
          icon={Trophy}
          color="amber"
        />
        <StatCard
          title="Events Received"
          value={overview.totalEventsReceived}
          subtitle="Validated & sequenced"
          icon={Zap}
          color="blue"
        />
      </div>

      {/* Status Bar */}
      <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${isBackendHealthy ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
            <Server size={18} />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-slate-400">Backend Server Health</div>
            <div className="text-sm font-bold text-white flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${isBackendHealthy ? 'bg-emerald-400' : 'bg-rose-400'}`} />
              {isBackendHealthy ? 'Healthy & Connected to MongoDB' : 'Connection Disconnected'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs text-slate-400">
          <div>
            <span className="block text-slate-500 font-semibold">Latest Inbound Event:</span>
            <span className="font-mono text-white">
              {overview.latestUpdateTimestamp ? new Date(overview.latestUpdateTimestamp).toLocaleTimeString() : 'Awaiting data...'}
            </span>
          </div>
          <div>
            <span className="block text-slate-500 font-semibold">Deduplication:</span>
            <span className="font-mono text-emerald-400">
              {overview.totalDuplicatesSkipped} skipped
            </span>
          </div>
        </div>
      </div>

      {/* Featured Live Match */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy size={18} className="text-cyan-400" />
            <h2 className="text-lg font-bold text-white">Featured Live Match</h2>
          </div>
          <Link
            to="/matches"
            className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
          >
            <span>View All Matches</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {matches.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {matches.slice(0, 2).map((match) => (
              <MatchScoreCard
                key={match.externalMatchId}
                match={match}
                isHighlighted={lastUpdatedMatchId === match.externalMatchId}
              />
            ))}
          </div>
        ) : (
          <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-8 text-center text-slate-400">
            <Clock size={32} className="mx-auto mb-2 text-slate-500" />
            <p className="font-semibold text-white">No active matches found</p>
            <p className="text-xs mt-1">
              Start the desktop browser or test source to begin streaming live match scores!
            </p>
          </div>
        )}
      </div>

      {/* Latest Events Stream Preview */}
      <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-white">Recent Event Stream</h3>
          <Link to="/console" className="text-xs font-semibold text-cyan-400 hover:underline">
            Open Full Console
          </Link>
        </div>

        {events.length > 0 ? (
          <div className="space-y-2">
            {events.slice(0, 5).map((e, idx) => (
              <div
                key={e.eventId || idx}
                className="flex items-center justify-between p-3 bg-[#090d16] border border-[#1e293b]/70 rounded-lg text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-cyan-400 font-semibold">{e.eventType}</span>
                  <span className="text-slate-400">Match: {e.matchId}</span>
                  {e.data?.runs !== undefined && (
                    <span className="font-mono text-white bg-slate-800 px-2 py-0.5 rounded">
                      {e.data.runs}/{e.data.wickets} ({e.data.overs} ov)
                    </span>
                  )}
                </div>
                <span className="font-mono text-slate-500 text-[11px]">
                  {e.timestamp ? new Date(e.timestamp).toLocaleTimeString() : ''}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 italic">No events received yet.</p>
        )}
      </div>
    </div>
  );
}
