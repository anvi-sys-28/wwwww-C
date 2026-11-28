const mongoose = require('mongoose');
const Match = require('../models/Match');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/livestream_db';

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const matches = [
    {
      externalMatchId: 'm-nz-ind',
      matchName: 'New Zealand A vs India A, 1st Unofficial Test',
      format: 'TEST',
      tournament: 'National teams. Unofficial Test',
      seriesName: 'New Zealand A tour of India 2026',
      venue: 'Eden Park, Auckland',
      battingTeam: 'New Zealand A',
      bowlingTeam: 'India A',
      teamA: 'New Zealand A',
      teamB: 'India A',
      matchStatus: 'LIVE',
      status: 'LIVE',
      currentInnings: 2,
      currentScore: {
        runs: 125,
        wickets: 2,
        overs: '14.0',
        runRate: 8.92,
        target: 464
      },
      currentOvers: '14.0',
      scoreA: '125/2 (14.0)',
      scoreB: '464/5',
      targetA: 125,
      targetB: 464,
      isBattingA: true,
      isBattingB: false,
      specialText: 'Day 2 - Session 2',
      ballEvent: '1',
      toss: 'NZ A opt to Bat',
      partnershipRuns: 40,
      partnershipBalls: 38,
      lastWicket: 'Finn Allen 41(30)',
      scorecard: {
        inningsNumber: 2,
        teamName: 'New Zealand A',
        bowlingTeamName: 'India A',
        runs: 125,
        wickets: 2,
        overs: '14.0',
        runRate: 8.92,
        batsmen: [
          {
            name: 'W Young',
            runs: 125,
            balls: 107,
            fours: 14,
            sixes: 3,
            strikeRate: 116.8,
            isStriker: false,
            dismissal: 'batting'
          },
          {
            name: 'M Bracewell',
            runs: 13,
            balls: 16,
            fours: 1,
            sixes: 0,
            strikeRate: 81.2,
            isStriker: true,
            dismissal: 'batting'
          },
          {
            name: 'Finn Allen',
            runs: 41,
            balls: 30,
            fours: 5,
            sixes: 2,
            strikeRate: 136.6,
            isStriker: false,
            dismissal: 'c Dhir b Bumrah'
          }
        ],
        bowlers: [
          {
            name: 'N Dhir',
            overs: '0.4',
            maidens: 0,
            runs: 8,
            wickets: 0,
            economy: 12.0,
            isCurrent: true
          },
          {
            name: 'Jasprit Bumrah',
            overs: '4.0',
            maidens: 1,
            runs: 22,
            wickets: 1,
            economy: 5.5,
            isCurrent: false
          }
        ]
      },
      lastUpdated: new Date()
    },
    {
      externalMatchId: 'm-sl-pak',
      matchName: 'Sri Lanka vs Pakistan, 1st Test',
      format: 'TEST',
      tournament: 'ICC World Championship 2026',
      seriesName: 'Sri Lanka tour of Pakistan 2026',
      venue: 'Gaddafi Stadium, Lahore',
      battingTeam: 'Sri Lanka',
      bowlingTeam: 'Pakistan',
      teamA: 'Sri Lanka',
      teamB: 'Pakistan',
      matchStatus: 'LIVE',
      status: 'LIVE',
      currentInnings: 2,
      currentScore: {
        runs: 221,
        wickets: 4,
        overs: '60.0',
        runRate: 3.68,
        target: 434
      },
      currentOvers: '60.0',
      scoreA: '221/4 (60.0)',
      scoreB: '434/9 (106.3)',
      targetA: 221,
      targetB: 434,
      isBattingA: true,
      isBattingB: false,
      specialText: 'Lunch Break',
      ballEvent: '0',
      toss: 'SL trail by 213 runs',
      partnershipRuns: 54,
      partnershipBalls: 68,
      lastWicket: 'A Mathews 38(72)',
      scorecard: {
        inningsNumber: 2,
        teamName: 'Sri Lanka',
        bowlingTeamName: 'Pakistan',
        runs: 221,
        wickets: 4,
        overs: '60.0',
        runRate: 3.68,
        batsmen: [
          {
            name: 'D de Silva',
            runs: 64,
            balls: 78,
            fours: 7,
            sixes: 1,
            strikeRate: 82.0,
            isStriker: false,
            dismissal: 'batting'
          },
          {
            name: 'K Mendis',
            runs: 42,
            balls: 51,
            fours: 5,
            sixes: 0,
            strikeRate: 82.3,
            isStriker: true,
            dismissal: 'batting'
          }
        ],
        bowlers: [
          {
            name: 'Shaheen Afridi',
            overs: '11.2',
            maidens: 2,
            runs: 34,
            wickets: 2,
            economy: 3.0,
            isCurrent: true
          }
        ]
      },
      lastUpdated: new Date()
    },
    {
      externalMatchId: 'm-ugn-rwa',
      matchName: 'UGN-W vs RWA-W, 2nd T20I',
      format: 'T20',
      tournament: 'Women\'s Victoria T20I Series 2026',
      seriesName: 'Women\'s Victoria T20I Series 2026',
      venue: 'Lugogo Cricket Oval, Kampala',
      battingTeam: 'UGN-W',
      bowlingTeam: 'RWA-W',
      teamA: 'UGN-W',
      teamB: 'RWA-W',
      matchStatus: 'LIVE',
      status: 'LIVE',
      currentInnings: 1,
      currentScore: {
        runs: 0,
        wickets: 0,
        overs: '0.0',
        runRate: 0.00,
        target: 0
      },
      currentOvers: '0.0',
      scoreA: '0/0 (0.0 ov)',
      scoreB: 'Bowling',
      targetA: 0,
      targetB: 0,
      isBattingA: true,
      isBattingB: false,
      specialText: 'Toss delay due to rain',
      ballEvent: '',
      toss: 'UGN-W are batting',
      partnershipRuns: 0,
      partnershipBalls: 0,
      lastWicket: '',
      lastUpdated: new Date()
    }
  ];

  for (const m of matches) {
    await Match.findOneAndUpdate(
      { externalMatchId: m.externalMatchId },
      { $set: m },
      { upsert: true, new: true }
    );
    console.log(`Seeded: ${m.externalMatchId} - ${m.matchName}`);
  }

  await mongoose.disconnect();
  console.log('Seeding complete.');
}

seed().catch(console.error);
