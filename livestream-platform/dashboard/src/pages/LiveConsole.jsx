import React, { useState } from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { Terminal, Search, Trash2, Pause, Play, ChevronDown, ChevronRight } from 'lucide-react';

export function LiveConsole() {
  const { events } = useLiveData();
  const [searchTerm, setSearchTerm] = useState('');
  const [isPaused, setIsPaused] = useState(false);
  const [expandedEventId, setExpandedEventId] = useState(null);

  const filteredEvents = events.filter((e) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      e.eventId?.toLowerCase().includes(term) ||
      e.eventType?.toLowerCase().includes(term) ||
      e.matchId?.toLowerCase().includes(term) ||
      e.sourceId?.toLowerCase().includes(term)
    );
  });

  const toggleExpand = (id) => {
    setExpandedEventId(prev => prev === id ? null : id);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Terminal className="text-cyan-400" />
            Live Event Console
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Standardized JSON events sequenced and ingested from connected browser sources.
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-[#111827] border border-[#1e293b] rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-48 sm:w-64"
            />
          </div>

          <button
            onClick={() => setIsPaused(!isPaused)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              isPaused
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            {isPaused ? <Play size={13} /> : <Pause size={13} />}
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </button>
        </div>
      </div>

      {/* Events Table / Stream */}
      <div className="bg-[#111827] border border-[#1e293b] rounded-xl overflow-hidden shadow-xl">
        <div className="p-3 bg-[#0a0f1d] border-b border-[#1e293b] flex items-center justify-between text-xs text-slate-400">
          <span className="font-semibold">Incoming Stream ({filteredEvents.length} events)</span>
          <span className="font-mono text-[11px] text-cyan-400">Strict Deduplication Active</span>
        </div>

        {filteredEvents.length > 0 ? (
          <div className="divide-y divide-[#1e293b]/60 font-mono text-xs">
            {filteredEvents.map((evt, idx) => {
              const isExpanded = expandedEventId === (evt.eventId || idx);
              const data = evt.data || evt.payload || {};

              return (
                <div key={evt.eventId || idx} className="hover:bg-[#162035]/50 transition-colors">
                  <div
                    onClick={() => toggleExpand(evt.eventId || idx)}
                    className="p-3.5 flex items-center justify-between cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <span className="text-slate-500 text-xs">
                        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </span>

                      <span className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-semibold text-[11px]">
                        {evt.eventType}
                      </span>

                      <span className="text-slate-400 truncate">
                        Match: <span className="text-white">{evt.matchId}</span>
                      </span>

                      <span className="hidden md:inline-block text-slate-500 truncate">
                        Src: {evt.sourceId || evt.source}
                      </span>

                      {data.runs !== undefined && (
                        <span className="font-bold text-emerald-400 ml-auto md:ml-0">
                          {data.runs}/{data.wickets} ({data.overs} ov)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-slate-500 text-[11px] ml-4">
                      <span className="hidden sm:inline-block">Seq #{evt.sequenceNumber || idx + 1}</span>
                      <span>{evt.timestamp ? new Date(evt.timestamp).toLocaleTimeString() : ''}</span>
                    </div>
                  </div>

                  {/* Expanded JSON details */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 bg-[#090e1a]/80 border-t border-[#1e293b]/50">
                      <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1 font-sans font-bold">
                        Full Event Payload:
                      </div>
                      <pre className="p-3 rounded-lg bg-[#050811] border border-[#1e293b] text-cyan-300 text-[11px] overflow-x-auto">
                        {JSON.stringify(evt, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-12 text-center text-slate-500">
            <Terminal size={32} className="mx-auto mb-2 text-slate-600" />
            <p className="font-medium text-slate-400">Console is quiet</p>
            <p className="text-xs mt-1">Waiting for data transfer events from the browser app...</p>
          </div>
        )}
      </div>
    </div>
  );
}
