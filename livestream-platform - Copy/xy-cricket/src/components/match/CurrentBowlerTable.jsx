import React from 'react';

export function CurrentBowlerTable({ scorecard, match }) {
  const activeScorecard = scorecard || (Array.isArray(match?.scorecard) ? match.scorecard[0] : match?.scorecard);
  const bowlers = activeScorecard?.bowlers || [
    { name: 'Pat Cummins', overs: '3.4', maidens: 0, runs: 34, wickets: 2, economy: 9.27, isCurrent: true },
    { name: 'Mitchell Starc', overs: '4.0', maidens: 0, runs: 38, wickets: 1, economy: 9.50, isCurrent: false }
  ];

  const currentBowler = bowlers.find(b => b.isCurrent) || bowlers[0];

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Bowler</h3>
        <span className="text-[11px] font-semibold text-slate-500">Active Spell</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#f8fafc] text-slate-500 font-semibold border-b border-slate-100">
            <tr>
              <th className="py-2.5 px-4 font-bold">Bowler</th>
              <th className="py-2.5 px-3 text-right">O</th>
              <th className="py-2.5 px-3 text-right">M</th>
              <th className="py-2.5 px-3 text-right">R</th>
              <th className="py-2.5 px-3 text-right">W</th>
              <th className="py-2.5 px-4 text-right">ECO</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono">
            {currentBowler && (
              <tr className="hover:bg-slate-50/80 transition-colors">
                <td className="py-2.5 px-4 font-sans font-bold text-slate-900 flex items-center gap-1.5">
                  <span>{currentBowler.name}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-600" title="Bowling Now" />
                </td>
                <td className="py-2.5 px-3 text-right text-slate-700">{currentBowler.overs}</td>
                <td className="py-2.5 px-3 text-right text-slate-500">{currentBowler.maidens}</td>
                <td className="py-2.5 px-3 text-right text-slate-700">{currentBowler.runs}</td>
                <td className="py-2.5 px-3 text-right font-black text-rose-600">{currentBowler.wickets}</td>
                <td className="py-2.5 px-4 text-right font-bold text-slate-800">{currentBowler.economy}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default CurrentBowlerTable;
