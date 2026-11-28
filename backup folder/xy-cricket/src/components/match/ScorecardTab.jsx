import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export function ScorecardTab({ match }) {
  if (!match) return null;
  const [collapsedInnings, setCollapsedInnings] = useState({});

  const toggleInnings = (idx) => {
    setCollapsedInnings(prev => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  const scorecard = match.scorecard || {
    inningsNumber: 1,
    teamName: match.battingTeam || match.teamA || 'India',
    bowlingTeamName: match.bowlingTeam || match.teamB || 'Australia',
    runs: match.currentScore?.runs || 154,
    wickets: match.currentScore?.wickets || 3,
    overs: match.currentScore?.overs || match.currentOvers || '16.4',
    runRate: match.currentScore?.runRate || 9.24,
    batsmen: [
      { name: 'Rohit Sharma (c)', dismissal: 'c Warner b Starc', runs: 38, balls: 24, fours: 4, sixes: 2, strikeRate: 158.3 },
      { name: 'Virat Kohli', dismissal: 'batting', runs: 68, balls: 47, fours: 6, sixes: 2, strikeRate: 144.6, isStriker: true },
      { name: 'Sanju Samson (wk)', dismissal: 'b Cummins', runs: 18, balls: 14, fours: 2, sixes: 0, strikeRate: 128.5 },
      { name: 'Hardik Pandya', dismissal: 'c Head b Zampa', runs: 12, balls: 9, fours: 1, sixes: 0, strikeRate: 133.3 },
      { name: 'Suryakumar Yadav', dismissal: 'batting', runs: 42, balls: 24, fours: 4, sixes: 2, strikeRate: 175.0, isStriker: false }
    ],
    bowlers: [
      { name: 'Mitchell Starc', overs: '4.0', maidens: 0, runs: 38, wickets: 1, economy: 9.50, wides: 2, noBalls: 0 },
      { name: 'Josh Hazlewood', overs: '4.0', maidens: 0, runs: 32, wickets: 0, economy: 8.00, wides: 1, noBalls: 0 },
      { name: 'Pat Cummins (c)', overs: '3.4', maidens: 0, runs: 34, wickets: 2, economy: 9.27, wides: 1, noBalls: 0, isCurrent: true },
      { name: 'Adam Zampa', overs: '3.0', maidens: 0, runs: 26, wickets: 1, economy: 8.66, wides: 0, noBalls: 0 },
      { name: 'Glenn Maxwell', overs: '2.0', maidens: 0, runs: 15, wickets: 0, economy: 7.50, wides: 1, noBalls: 0 }
    ],
    extras: { total: 9, byes: 1, legByes: 2, wides: 5, noBalls: 1 },
    fallOfWickets: [
      { score: '42/1', player: 'Rohit Sharma', over: '4.3' },
      { score: '89/2', player: 'Sanju Samson', over: '9.5' },
      { score: '138/3', player: 'Hardik Pandya', over: '15.1' }
    ],
    partnerships: [
      { playerA: 'Rohit Sharma', playerB: 'Virat Kohli', runs: 42, balls: 27 },
      { playerA: 'Virat Kohli', playerB: 'Sanju Samson', runs: 47, balls: 32 },
      { playerA: 'Virat Kohli', playerB: 'Hardik Pandya', runs: 49, balls: 32 },
      { playerA: 'Virat Kohli', playerB: 'Suryakumar Yadav', runs: 16, balls: 8, isCurrent: true }
    ]
  };

  // Multiple innings support (e.g. 1st Innings and completed 2nd innings)
  const inningsList = [scorecard];

  return (
    <div className="space-y-6">
      {inningsList.map((innings, idx) => {
        const isCollapsed = collapsedInnings[idx];

        return (
          <div key={idx} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            {/* Innings Header (Collapsible) */}
            <div
              onClick={() => toggleInnings(idx)}
              className="bg-[#0a192f] text-white px-5 py-3.5 flex items-center justify-between cursor-pointer select-none hover:bg-[#0d213f] transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="text-base font-black tracking-tight">{innings.teamName} 1st Innings</span>
                <span className="font-mono text-cyan-400 font-bold text-base">
                  {innings.runs}/{innings.wickets} <span className="text-xs text-slate-400 font-normal">({innings.overs} Ov)</span>
                </span>
                <span className="text-[11px] font-mono text-emerald-400 font-semibold hidden sm:inline-block">
                  RR: {innings.runRate || '9.24'}
                </span>
              </div>

              <div className="text-slate-400 hover:text-white">
                {isCollapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
              </div>
            </div>

            {!isCollapsed && (
              <div className="p-0">
                {/* Batting Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f8fafc] text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-4">Batter</th>
                        <th className="py-2.5 px-3">Dismissal</th>
                        <th className="py-2.5 px-3 text-right">R</th>
                        <th className="py-2.5 px-3 text-right">B</th>
                        <th className="py-2.5 px-3 text-right">4s</th>
                        <th className="py-2.5 px-3 text-right">6s</th>
                        <th className="py-2.5 px-4 text-right">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {(innings.batsmen || []).map((b, bIdx) => (
                        <tr key={bIdx} className="hover:bg-slate-50 transition-colors">
                          <td className="py-2.5 px-4 font-sans font-bold text-slate-900">
                            {b.name}
                            {b.isStriker && <span className="text-cyan-600 font-bold ml-1">*</span>}
                          </td>
                          <td className="py-2.5 px-3 font-sans text-slate-500 italic text-[11px]">
                            {b.dismissal}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900 text-sm">{b.runs}</td>
                          <td className="py-2.5 px-3 text-right text-slate-600">{b.balls}</td>
                          <td className="py-2.5 px-3 text-right text-slate-600">{b.fours}</td>
                          <td className="py-2.5 px-3 text-right text-slate-600">{b.sixes}</td>
                          <td className="py-2.5 px-4 text-right text-slate-800 font-semibold">{b.strikeRate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Extras & Total Summary */}
                <div className="bg-slate-50/80 px-4 py-2.5 border-t border-b border-slate-200 text-xs flex flex-wrap items-center justify-between gap-4 font-medium text-slate-700">
                  <div>
                    <span className="font-bold text-slate-900">Extras: </span>
                    <span className="font-mono text-slate-600">
                      {innings.extras?.total || 9} (b {innings.extras?.byes || 1}, lb {innings.extras?.legByes || 2}, w {innings.extras?.wides || 5}, nb {innings.extras?.noBalls || 1})
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900">Total: </span>
                    <span className="font-mono font-bold text-cyan-800 text-sm">
                      {innings.runs}/{innings.wickets}
                    </span>
                    <span className="text-slate-500 text-[11px] ml-1">({innings.overs} Overs, RR: {innings.runRate || '9.24'})</span>
                  </div>
                </div>

                {/* Bowling Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f8fafc] text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-4">Bowler</th>
                        <th className="py-2.5 px-3 text-right">O</th>
                        <th className="py-2.5 px-3 text-right">M</th>
                        <th className="py-2.5 px-3 text-right">R</th>
                        <th className="py-2.5 px-3 text-right">W</th>
                        <th className="py-2.5 px-3 text-right">ECON</th>
                        <th className="py-2.5 px-3 text-right">WD</th>
                        <th className="py-2.5 px-4 text-right">NB</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {(innings.bowlers || []).map((bw, bwIdx) => (
                        <tr key={bwIdx} className="hover:bg-slate-50 transition-colors">
                          <td className="py-2.5 px-4 font-sans font-bold text-slate-900">
                            {bw.name}
                            {bw.isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-cyan-600 inline-block ml-1.5" />}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-700">{bw.overs}</td>
                          <td className="py-2.5 px-3 text-right text-slate-500">{bw.maidens}</td>
                          <td className="py-2.5 px-3 text-right text-slate-700 font-semibold">{bw.runs}</td>
                          <td className="py-2.5 px-3 text-right font-black text-rose-600 text-sm">{bw.wickets}</td>
                          <td className="py-2.5 px-3 text-right text-slate-800 font-semibold">{bw.economy}</td>
                          <td className="py-2.5 px-3 text-right text-slate-500">{bw.wides || 0}</td>
                          <td className="py-2.5 px-4 text-right text-slate-500">{bw.noBalls || 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Fall of Wickets */}
                <div className="p-4 border-t border-slate-200 bg-white">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">Fall of Wickets</h4>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {(innings.fallOfWickets || []).map((fow, fIdx) => (
                      <span key={fIdx} className="px-2.5 py-1 rounded bg-slate-100 border border-slate-200 text-slate-700 font-medium">
                        <strong className="font-mono text-rose-600">{fow.score}</strong> ({fow.player}, {fow.over} ov)
                      </span>
                    ))}
                  </div>
                </div>

                {/* Partnerships */}
                <div className="p-4 border-t border-slate-200 bg-slate-50/50">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">Key Partnerships</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {(innings.partnerships || []).map((pt, pIdx) => (
                      <div key={pIdx} className="p-2.5 bg-white border border-slate-200 rounded-lg flex justify-between items-center">
                        <span className="font-semibold text-slate-800">{pt.playerA} & {pt.playerB}</span>
                        <span className="font-mono font-bold text-cyan-700">{pt.runs} runs <span className="text-[10px] text-slate-500 font-normal">({pt.balls}b)</span></span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default ScorecardTab;
