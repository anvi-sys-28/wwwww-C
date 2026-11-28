const mongoose = require('mongoose');
const { MATCH_STATUS } = require('../config/constants');

const CommentSchema = new mongoose.Schema(
  {
    commentId: { type: String, required: true },
    author: { type: String, required: true },
    text: { type: String, required: true },
    likes: { type: Number, default: 0 },
    timestamp: { type: Date, default: Date.now }
  },
  { _id: false }
);

const BallEventSchema = new mongoose.Schema(
  {
    ballString: { type: String, required: true }, // e.g. "16.4"
    event: { type: String, default: '1' }, // "0", "1", "2", "4", "6", "W"
    runs: { type: Number, default: 0 },
    commentary: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now }
  },
  { _id: false }
);

const MatchSchema = new mongoose.Schema(
  {
    externalMatchId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    matchName: {
      type: String,
      required: true,
      trim: true
    },
    format: {
      type: String,
      default: 'T20I'
    },
    tournament: {
      type: String,
      default: 'ICC World Championship 2026'
    },
    seriesName: {
      type: String,
      default: 'ICC Championship Cup'
    },
    venue: {
      type: String,
      default: 'Melbourne Cricket Ground, Melbourne'
    },
    matchDate: {
      type: Date,
      default: Date.now
    },
    toss: {
      type: mongoose.Schema.Types.Mixed,
      default: 'Rocks opt to Bat'
    },
    teamLogo: {
      type: String,
      default: ''
    },
    specialText: {
      type: String,
      default: ''
    },
    ballEvent: {
      type: String,
      default: '1'
    },
    umpires: {
      type: [String],
      default: ['Richard Illingworth', 'Rod Tucker']
    },
    referee: {
      type: String,
      default: 'Javagal Srinath'
    },
    teamA: {
      type: String,
      required: true,
      trim: true
    },
    teamB: {
      type: String,
      required: true,
      trim: true
    },
    battingTeam: {
      type: String,
      default: ''
    },
    bowlingTeam: {
      type: String,
      default: ''
    },
    currentScore: {
      runs: { type: Number, default: 0 },
      wickets: { type: Number, default: 0 },
      overs: { type: String, default: '0.0' },
      runRate: { type: Number, default: 0.0 },
      target: { type: Number, default: 0 }
    },
    scoreA: {
      type: String,
      default: ''
    },
    scoreB: {
      type: String,
      default: ''
    },
    currentOvers: {
      type: String,
      default: '0.0'
    },
    matchStatus: {
      type: String,
      enum: Object.values(MATCH_STATUS),
      default: MATCH_STATUS.LIVE
    },
    result: {
      type: String,
      default: ''
    },
    playingXI: {
      teamA: {
        type: [String],
        default: [
          'Rohit Sharma (c)', 'Virat Kohli', 'Suryakumar Yadav', 'Sanju Samson (wk)',
          'Hardik Pandya', 'Rinku Singh', 'Axar Patel', 'Ravindra Jadeja',
          'Kuldeep Yadav', 'Jasprit Bumrah', 'Arshdeep Singh'
        ]
      },
      teamB: {
        type: [String],
        default: [
          'Travis Head', 'David Warner', 'Mitchell Marsh (c)', 'Glenn Maxwell',
          'Marcus Stoinis', 'Tim David', 'Matthew Wade (wk)', 'Pat Cummins',
          'Mitchell Starc', 'Adam Zampa', 'Josh Hazlewood'
        ]
      }
    },
    recentBalls: {
      type: [String],
      default: []
    },
    ballByBall: {
      type: [BallEventSchema],
      default: []
    },
    scorecard: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    comments: {
      type: [CommentSchema],
      default: []
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    },
    sourceId: {
      type: String,
      default: 'unknown'
    }
  },
  {
    timestamps: true
  }
);

MatchSchema.index({ matchStatus: 1 });
MatchSchema.index({ lastUpdated: -1 });

module.exports = mongoose.model('Match', MatchSchema);
