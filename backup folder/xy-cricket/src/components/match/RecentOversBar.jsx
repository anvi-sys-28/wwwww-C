import React from 'react';
import { BallIndicator } from '../common/BallIndicator';

export function RecentOversBar({ match }) {
  if (!match) return null;
  const ballByBall = match?.ballByBall || [];
  const recentBalls = match?.recentBalls || [];

  // Get last 6-12 balls for the recent over indicators
  const displayBalls = ballByBall.length > 0
    ? ballByBall.slice(0, 8).map(b => b.event)
    : ['1', 'W', '4', '1', '2', '0'];

  const lastBallCommentary = ballByBall[0]?.commentary || recentBalls[0] || 'Single taken into the deep, strike rotated.';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
      {/* Recent Balls Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Recent Balls:</span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {displayBalls.map((b, idx) => (
              <BallIndicator key={idx} event={b} size="md" />
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Overs: <span className="font-mono font-bold text-slate-800">{match.currentScore?.overs || match.currentOvers || '16.4'}</span>
        </div>
      </div>

      {/* Last Ball Highlight Box */}
      <div className="bg-cyan-50/70 border border-cyan-200/80 rounded-lg p-3 flex items-start gap-3">
        <span className="px-2 py-0.5 rounded bg-cyan-600 text-white font-black text-[10px] tracking-wider uppercase whitespace-nowrap mt-0.5">
          Last Ball
        </span>
        <p className="text-xs text-slate-800 font-medium leading-relaxed">
          {lastBallCommentary}
        </p>
      </div>
    </div>
  );
}

export default RecentOversBar;
