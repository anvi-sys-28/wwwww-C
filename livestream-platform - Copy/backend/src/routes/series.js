const express = require('express');
const router = express.Router();

const SERIES_DATA = [
  {
    id: 'icc-world-t20-2026',
    name: 'ICC World T20 Championship 2026',
    format: 'T20',
    dates: 'Nov 01 - Nov 28, 2026',
    teamsCount: 8,
    status: 'In Progress',
    pointsTable: [
      { rank: 1, team: 'India', played: 4, won: 3, lost: 1, tie: 0, nrr: '+1.450', points: 6 },
      { rank: 2, team: 'Australia', played: 4, won: 3, lost: 1, tie: 0, nrr: '+0.890', points: 6 },
      { rank: 3, team: 'South Africa', played: 4, won: 2, lost: 2, tie: 0, nrr: '+0.320', points: 4 },
      { rank: 4, team: 'England', played: 4, won: 2, lost: 2, tie: 0, nrr: '-0.150', points: 4 },
      { rank: 5, team: 'New Zealand', played: 4, won: 1, lost: 3, tie: 0, nrr: '-0.740', points: 2 },
      { rank: 6, team: 'Pakistan', played: 4, won: 1, lost: 3, tie: 0, nrr: '-1.120', points: 2 }
    ],
    stats: {
      mostRuns: [
        { player: 'Virat Kohli', team: 'IND', runs: 248, matches: 4, average: 82.66, strikeRate: 144.18, high: '82*' },
        { player: 'Travis Head', team: 'AUS', runs: 215, matches: 4, average: 53.75, strikeRate: 172.00, high: '89' },
        { player: 'Suryakumar Yadav', team: 'IND', runs: 186, matches: 4, average: 46.50, strikeRate: 184.15, high: '68' },
        { player: 'Jos Buttler', team: 'ENG', runs: 164, matches: 4, average: 41.00, strikeRate: 149.09, high: '73' }
      ],
      mostWickets: [
        { player: 'Jasprit Bumrah', team: 'IND', wickets: 10, overs: '16.0', economy: 5.81, best: '4/14' },
        { player: 'Pat Cummins', team: 'AUS', wickets: 9, overs: '15.4', economy: 7.20, best: '3/19' },
        { player: 'Anrich Nortje', team: 'SA', wickets: 8, overs: '16.0', economy: 6.75, best: '3/22' },
        { player: 'Adam Zampa', team: 'AUS', wickets: 8, overs: '16.0', economy: 7.12, best: '3/26' }
      ],
      teamRecords: {
        highestTotal: 'India 218/4 vs England',
        lowestTotal: 'Pakistan 112/10 vs South Africa',
        bestBowling: 'Jasprit Bumrah (IND) 4/14 vs Australia'
      }
    }
  },
  {
    id: 'border-gavaskar-trophy',
    name: 'Border-Gavaskar Trophy 2026/27',
    format: 'Test',
    dates: 'Dec 05, 2026 - Jan 12, 2027',
    teamsCount: 2,
    status: 'Upcoming',
    pointsTable: [],
    stats: {}
  }
];

router.get('/', (req, res) => {
  res.json({ success: true, data: SERIES_DATA });
});

router.get('/:id', (req, res) => {
  const series = SERIES_DATA.find(s => s.id === req.params.id) || SERIES_DATA[0];
  res.json({ success: true, data: series });
});

module.exports = router;
