import React from 'react';

export function CurrentBatsmenTable({ scorecard, match }) {
  const activeScorecard = scorecard || (Array.isArray(match?.scorecard) ? match.scorecard[0] : match?.scorecard);
  const batsmen = activeScorecard?.batsmen || [
    { name: 'Virat Kohli', runs: 68, balls: 47, fours: 6, sixes: 2, strikeRate: 144.6, isStriker: true },
    { name: 'Suryakumar Yadav', runs: 42, balls: 24, fours: 4, sixes: 2, strikeRate: 175.0, isStriker: false }
  ];

  // Filter to active batsmen (batting)
  const activeBatsmen = batsmen.filter(b => !b.dismissal || b.dismissal === 'batting').slice(0, 2);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Batter</h3>
        <span className="text-[11px] font-semibold text-slate-500">Current Innings</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#f8fafc] text-slate-500 font-semibold border-b border-slate-100">
            <tr>
              <th className="py-2.5 px-4 font-bold">Batter</th>
              <th className="py-2.5 px-3 text-right">R</th>
              <th className="py-2.5 px-3 text-right">B</th>
              <th className="py-2.5 px-3 text-right">4s</th>
              <th className="py-2.5 px-3 text-right">6s</th>
              <th className="py-2.5 px-4 text-right">SR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono">
            {activeBatsmen.map((b, idx) => (
              <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                <td className="py-2.5 px-4 font-sans font-bold text-slate-900 flex items-center gap-1.5">
                  <span>{b.name}</span>
                  {b.isStriker && (
                    <span className="text-cyan-600 font-black text-sm" title="On Strike">*</span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-right font-bold text-cyan-700 text-sm">{b.runs}</td>
                <td className="py-2.5 px-3 text-right text-slate-600">{b.balls}</td>
                <td className="py-2.5 px-3 text-right text-slate-600">{b.fours}</td>
                <td className="py-2.5 px-3 text-right text-slate-600">{b.sixes}</td>
                <td className="py-2.5 px-4 text-right font-bold text-slate-800">{b.strikeRate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default CurrentBatsmenTable;
