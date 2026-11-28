import React, { useState } from 'react';
import { BallIndicator } from '../common/BallIndicator';
import { Clock, Filter } from 'lucide-react';

export function BallByBallCommentary({ match }) {
  if (!match) return null;
  const [filter, setFilter] = useState('ALL');
  const ballByBall = match?.ballByBall || [];
  const recentBalls = match?.recentBalls || [];

  // Default entries if freshly loaded
  const entries = ballByBall.length > 0 ? ballByBall : [
    {
      ballString: '16.4',
      event: '1',
      runs: 154,
      commentary: 'Single taken to deep mid-wicket by Kohli. Controlled push into the gap, easy run.',
      timestamp: new Date()
    },
    {
      ballString: '16.3',
      event: 'W',
      runs: 153,
      commentary: 'WICKET! Edged and taken cleanly by Matthew Wade! Starc strikes with a searing lifter outside off stump.',
      timestamp: new Date(Date.now() - 30000)
    },
    {
      ballString: '16.2',
      event: '4',
      runs: 153,
      commentary: 'FOUR! Smashed down the ground past mid-off with supreme authority. Picked the length early.',
      timestamp: new Date(Date.now() - 60000)
    },
    {
      ballString: '16.1',
      event: '1',
      runs: 149,
      commentary: 'Single worked away neatly on the on-side. Good call and sharp running between the wickets.',
      timestamp: new Date(Date.now() - 90000)
    },
    {
      ballString: '15.6',
      event: '6',
      runs: 148,
      commentary: 'SIX! Enormous hit sailing deep into the stands over mid-wicket! Clean strike into the second tier.',
      timestamp: new Date(Date.now() - 120000)
    },
    {
      ballString: '15.5',
      event: '0',
      runs: 142,
      commentary: 'Dot ball, solid defensive push back to the bowler. Well fielded off his own bowling.',
      timestamp: new Date(Date.now() - 150000)
    }
  ];

  const filteredEntries = entries.filter((b) => {
    if (filter === 'ALL') return true;
    if (filter === 'BOUNDARIES') return b.event === '4' || b.event === '6';
    if (filter === 'WICKETS') return b.event === 'W' || b.commentary?.toUpperCase().includes('WICKET');
    return true;
  });

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      {/* Header & Filter Controls */}
      <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          Ball-by-Ball Commentary
        </h3>

        <div className="flex items-center gap-1.5 text-xs">
          <Filter size={13} className="text-slate-400 mr-1" />
          {['ALL', 'BOUNDARIES', 'WICKETS'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                filter === f
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Commentary Stream */}
      <div className="divide-y divide-slate-100">
        {filteredEntries.map((b, idx) => (
          <div key={idx} className="p-4 hover:bg-slate-50/80 transition-colors flex items-start gap-4">
            {/* Over pill & circular indicator */}
            <div className="flex flex-col items-center gap-1 pt-0.5 min-w-[52px]">
              <span className="font-mono font-bold text-xs text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                {b.ballString}
              </span>
              <BallIndicator event={b.event} size="sm" />
            </div>

            {/* Commentary Text & Total Score */}
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1">
                <span className={`text-xs font-black uppercase ${
                  b.event === 'W' ? 'text-rose-600' : b.event === '4' || b.event === '6' ? 'text-amber-600 font-extrabold' : 'text-slate-800'
                }`}>
                  {b.event === 'W' ? 'WICKET!' : b.event === '4' ? 'FOUR RUNS' : b.event === '6' ? 'SIX RUNS' : `${b.event} RUN`}
                </span>
                {b.runs !== undefined && (
                  <span className="font-mono text-[11px] font-bold text-slate-500">
                    Team Score: {b.runs}
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-700 leading-relaxed font-normal">
                {b.commentary}
              </p>

              {b.timestamp && (
                <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1.5 font-mono">
                  <Clock size={10} />
                  <span>{new Date(b.timestamp).toLocaleTimeString()}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default BallByBallCommentary;
