import React, { useState } from 'react';
import { Users, Shield, Award, ChevronRight, Search } from 'lucide-react';

const TEAMS = [
  {
    id: 'ind',
    name: 'India',
    shortName: 'IND',
    ranking: { t20: 1, odi: 1, test: 2 },
    captain: 'Rohit Sharma / Suryakumar Yadav (T20I)',
    coach: 'Gautam Gambhir',
    form: ['W', 'W', 'W', 'L', 'W'],
    squad: [
      { name: 'Rohit Sharma', role: 'Top-order Batter' },
      { name: 'Virat Kohli', role: 'Batter' },
      { name: 'Suryakumar Yadav', role: 'Batter (Capt)' },
      { name: 'Rishabh Pant', role: 'Wicketkeeper' },
      { name: 'Hardik Pandya', role: 'All-rounder' },
      { name: 'Axar Patel', role: 'All-rounder' },
      { name: 'Ravindra Jadeja', role: 'All-rounder' },
      { name: 'Jasprit Bumrah', role: 'Fast Bowler' },
      { name: 'Arshdeep Singh', role: 'Fast Bowler' },
      { name: 'Kuldeep Yadav', role: 'Spin Bowler' },
      { name: 'Mohammed Siraj', role: 'Fast Bowler' }
    ]
  },
  {
    id: 'aus',
    name: 'Australia',
    shortName: 'AUS',
    ranking: { t20: 2, odi: 2, test: 1 },
    captain: 'Mitchell Marsh (T20I) / Pat Cummins',
    coach: 'Andrew McDonald',
    form: ['W', 'L', 'W', 'W', 'L'],
    squad: [
      { name: 'Travis Head', role: 'Opening Batter' },
      { name: 'David Warner', role: 'Opening Batter' },
      { name: 'Mitchell Marsh', role: 'All-rounder (Capt)' },
      { name: 'Glenn Maxwell', role: 'All-rounder' },
      { name: 'Marcus Stoinis', role: 'All-rounder' },
      { name: 'Tim David', role: 'Batter / Finisher' },
      { name: 'Matthew Wade', role: 'Wicketkeeper' },
      { name: 'Pat Cummins', role: 'Fast Bowler' },
      { name: 'Mitchell Starc', role: 'Fast Bowler' },
      { name: 'Adam Zampa', role: 'Leg Spinner' },
      { name: 'Josh Hazlewood', role: 'Fast Bowler' }
    ]
  },
  {
    id: 'eng',
    name: 'England',
    shortName: 'ENG',
    ranking: { t20: 3, odi: 4, test: 3 },
    captain: 'Jos Buttler',
    coach: 'Brendon McCullum',
    form: ['L', 'W', 'L', 'W', 'W'],
    squad: [
      { name: 'Jos Buttler', role: 'Wicketkeeper (Capt)' },
      { name: 'Phil Salt', role: 'Opening Batter' },
      { name: 'Jonny Bairstow', role: 'Batter' },
      { name: 'Harry Brook', role: 'Middle-order Batter' },
      { name: 'Moeen Ali', role: 'All-rounder' },
      { name: 'Liam Livingstone', role: 'All-rounder' },
      { name: 'Sam Curran', role: 'All-rounder' },
      { name: 'Chris Jordan', role: 'Fast Bowler' },
      { name: 'Jofra Archer', role: 'Fast Bowler' },
      { name: 'Adil Rashid', role: 'Leg Spinner' },
      { name: 'Reece Topley', role: 'Fast Bowler' }
    ]
  },
  {
    id: 'sa',
    name: 'South Africa',
    shortName: 'SA',
    ranking: { t20: 4, odi: 3, test: 4 },
    captain: 'Aiden Markram',
    coach: 'Rob Walter',
    form: ['W', 'W', 'W', 'L', 'L'],
    squad: [
      { name: 'Quinton de Kock', role: 'Wicketkeeper' },
      { name: 'Reeza Hendricks', role: 'Batter' },
      { name: 'Aiden Markram', role: 'Batter (Capt)' },
      { name: 'Heinrich Klaasen', role: 'Wicketkeeper Batter' },
      { name: 'David Miller', role: 'Finisher' },
      { name: 'Tristan Stubbs', role: 'Batter' },
      { name: 'Marco Jansen', role: 'All-rounder' },
      { name: 'Keshav Maharaj', role: 'Spin Bowler' },
      { name: 'Kagiso Rabada', role: 'Fast Bowler' },
      { name: 'Anrich Nortje', role: 'Fast Bowler' },
      { name: 'Tabraiz Shamsi', role: 'Spin Bowler' }
    ]
  }
];

export default function TeamsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeam, setSelectedTeam] = useState(null);

  const filtered = TEAMS.filter(t =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.shortName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-navy-950 uppercase tracking-wide flex items-center gap-2">
            <Users className="w-5 h-5 text-cyan-600" />
            International Teams & Squad Rosters
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Global national teams, official squads, current captains, and ICC world rankings.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search country or code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-white"
          />
        </div>
      </div>

      {/* Teams Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((t) => (
          <div
            key={t.id}
            className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-navy-900 text-cyan-400 font-black text-sm flex items-center justify-center shadow-sm">
                    {t.shortName}
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-navy-950">{t.name}</h2>
                    <span className="text-xs text-gray-500">ICC Full Member</span>
                  </div>
                </div>

                {/* Form Badges */}
                <div className="flex items-center gap-1">
                  {t.form.map((res, i) => (
                    <span
                      key={i}
                      className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center ${
                        res === 'W' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {res}
                    </span>
                  ))}
                </div>
              </div>

              {/* Key Details */}
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 bg-gray-50 rounded-lg">
                  <span className="text-[10px] text-gray-400 font-semibold uppercase block">Captain</span>
                  <span className="font-bold text-navy-950 mt-0.5 block truncate">{t.captain}</span>
                </div>
                <div className="p-2.5 bg-gray-50 rounded-lg">
                  <span className="text-[10px] text-gray-400 font-semibold uppercase block">Head Coach</span>
                  <span className="font-bold text-navy-950 mt-0.5 block truncate">{t.coach}</span>
                </div>
              </div>

              {/* ICC Rankings Bar */}
              <div className="mt-3 p-2.5 bg-navy-950 text-white rounded-lg flex items-center justify-around text-xs">
                <div className="text-center">
                  <span className="text-[10px] text-navy-300 block">T20 Rank</span>
                  <span className="font-black text-cyan-400 text-sm">#{t.ranking.t20}</span>
                </div>
                <div className="h-6 w-px bg-navy-800"></div>
                <div className="text-center">
                  <span className="text-[10px] text-navy-300 block">ODI Rank</span>
                  <span className="font-black text-white text-sm">#{t.ranking.odi}</span>
                </div>
                <div className="h-6 w-px bg-navy-800"></div>
                <div className="text-center">
                  <span className="text-[10px] text-navy-300 block">Test Rank</span>
                  <span className="font-black text-white text-sm">#{t.ranking.test}</span>
                </div>
              </div>
            </div>

            {/* View Full Squad Button */}
            <div className="mt-5 pt-3 border-t border-gray-100 flex justify-between items-center">
              <span className="text-xs text-gray-500">{t.squad.length} Players Registered</span>
              <button
                onClick={() => setSelectedTeam(t)}
                className="px-3.5 py-1.5 bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold rounded-lg transition-colors inline-flex items-center gap-1"
              >
                <span>View Full Squad</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Squad Modal */}
      {selectedTeam && (
        <div className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-gray-200 p-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-navy-900 text-cyan-400 font-bold flex items-center justify-center">
                  {selectedTeam.shortName}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-navy-950">{selectedTeam.name} Official Squad</h3>
                  <p className="text-xs text-gray-500">World Championship 2026 Roster</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTeam(null)}
                className="text-gray-400 hover:text-navy-950 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 divide-y divide-gray-100">
              {selectedTeam.squad.map((player, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-5 text-gray-400 font-mono text-[10px]">{idx + 1}.</span>
                    <span className="font-bold text-navy-950">{player.name}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 font-medium text-[11px]">
                    {player.role}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setSelectedTeam(null)}
                className="px-4 py-2 bg-navy-900 text-white rounded-lg text-xs font-bold hover:bg-navy-800"
              >
                Close Roster
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
