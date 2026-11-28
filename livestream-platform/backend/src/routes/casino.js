const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Match = require('../models/Match');
const CasinoBet = require('../models/CasinoBet');
const CasinoRound = require('../models/CasinoRound');
const CoinRequest = require('../models/CoinRequest');
const { broadcast } = require('../sockets/socketHandler');

// Memory cache for active in-flight round wagers (synced with MongoDB CasinoBet)
const activeRouletteBetsByRound = new Map();
const activeAndarBaharBetsByRound = new Map();

// Real-Time Online Presence Tracking (No Fake / Mock Numbers!)
const activePresenceSessions = new Map(); // key: sessionId or userId, value: { lastSeen, gameId, userId }

function recordPresence(identifier, gameId = 'roulette', userId = null) {
  if (!identifier) return;
  activePresenceSessions.set(identifier, {
    lastSeen: Date.now(),
    gameId,
    userId: userId || identifier
  });
}

function getActiveCounts() {
  const now = Date.now();
  const cutoff = now - 15000; // 15 second heartbeat window
  let rouletteCount = 0;
  let andarBaharCount = 0;

  for (const [id, session] of activePresenceSessions.entries()) {
    if (session.lastSeen >= cutoff) {
      if (session.gameId === 'roulette') {
        rouletteCount++;
      } else if (session.gameId === 'andar-bahar') {
        andarBaharCount++;
      } else {
        rouletteCount++; // general visitor
      }
    } else {
      activePresenceSessions.delete(id);
    }
  }

  return { rouletteCount, andarBaharCount };
}

// Clean old mock data and seed default accounts
async function cleanOldDatabase() {
  try {
    // 1. Purge old mock matches from earlier test suites
    await Match.deleteMany({
      externalMatchId: { $regex: /^(match-cricket-2026-|match-mock-|match-e2e-)/ }
    });

    // 2. Purge dummy test users (fake mock accounts)
    await User.deleteMany({
      userId: { $in: ['VIP_Player', 'Arjun_K', 'Rohit_99', 'Pooja_S', 'HighRoller', 'LuckyStrike', 'ZeroHunter'] }
    });

    // 3. Ensure primary admin account exists
    let adminUser = await User.findOne({ userId: 'admin' });
    if (!adminUser) {
      adminUser = await User.create({
        userId: 'admin',
        password: 'admin123',
        role: 'ADMIN',
        coins: 100000,
        status: 'ACTIVE'
      });
      console.log('✅ Created default admin account (admin / admin123)');
    }

    console.log('🧹 Cleaned old database mock data successfully');
  } catch (err) {
    console.warn('[Database] Cleanup warning:', err.message);
  }
}

// Run cleanup at startup
cleanOldDatabase();

const ROULETTE_RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

// Official European Roulette Wheel order (37 pockets: 0 to 36)
const EUROPEAN_WHEEL_SEQUENCE = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26
];

// Available HD recorded video numbers (21 videos)
const AVAILABLE_ROULETTE_NUMBERS = [
  1, 2, 3, 7, 8, 9, 10, 11, 13, 14, 15, 18, 20, 21, 22, 26, 27, 29, 31, 33, 34
];

// Admin target override for testing & live control (null = auto dynamic cycle)
let adminSelectedRouletteWinner = null;
let adminSelectedAndarBaharWinner = null;

function getWheelNeighbors(num) {
  const idx = EUROPEAN_WHEEL_SEQUENCE.indexOf(num);
  if (idx === -1) return { left: 9, center: 22, right: 18 };
  const left = idx === 0 ? EUROPEAN_WHEEL_SEQUENCE[EUROPEAN_WHEEL_SEQUENCE.length - 1] : EUROPEAN_WHEEL_SEQUENCE[idx - 1];
  const right = idx === EUROPEAN_WHEEL_SEQUENCE.length - 1 ? EUROPEAN_WHEEL_SEQUENCE[0] : EUROPEAN_WHEEL_SEQUENCE[idx + 1];
  return { left, center: num, right };
}

// Universal timing synchronized between game client and admin monitor
const ROULETTE_TIMING = {
  BETTING_MS: 18000,     // 18.0s betting window
  SPINNING_MS: 28000,    // 28.0s (2.8s BETS CLOSED + ~25s number video)
  SETTLED_MS: 6000,      // 6.0s settled (start.mp4 plays here to bridge round seamlessly)
  TOTAL_CYCLE_MS: 52000  // 52.0s total cycle
};

const ANDAR_BAHAR_TIMING = {
  BETTING_MS: 15000,
  DEALING_MS: 20000,
  TOTAL_CYCLE_MS: 35000
};

// Helper: Calculate live state for European Roulette
function getRouletteLiveState(now = Date.now()) {
  const { TOTAL_CYCLE_MS, BETTING_MS, SPINNING_MS } = ROULETTE_TIMING;
  const cycleTime = now % TOTAL_CYCLE_MS;
  const roundId = Math.floor(now / TOTAL_CYCLE_MS);

  let phase = 'betting';
  let timeRemaining = (BETTING_MS - cycleTime) / 1000;

  if (cycleTime >= BETTING_MS + SPINNING_MS) {
    phase = 'settled';
    timeRemaining = (TOTAL_CYCLE_MS - cycleTime) / 1000;
  } else if (cycleTime >= BETTING_MS) {
    phase = 'spinning';
    timeRemaining = (BETTING_MS + SPINNING_MS - cycleTime) / 1000;
  }

  const winningNumber = adminSelectedRouletteWinner !== null
    ? adminSelectedRouletteWinner
    : AVAILABLE_ROULETTE_NUMBERS[(roundId * 7 + 13) % AVAILABLE_ROULETTE_NUMBERS.length];

  const neighbors = getWheelNeighbors(winningNumber);
  const color = winningNumber === 0 ? 'GREEN' : ROULETTE_RED_NUMBERS.has(winningNumber) ? 'RED' : 'BLACK';

  const currentRoundBets = activeRouletteBetsByRound.get(roundId) || [];
  const totalCurrentWager = currentRoundBets.reduce((sum, b) => sum + (Number(b.amount) || 0), 0);

  return {
    roundId,
    phase,
    timeRemaining: Math.max(0, Math.round(timeRemaining * 10) / 10),
    winningNumber,
    winningColor: color,
    neighbors,
    videoUrl: `/videos/roulette/${winningNumber}.mp4`,
    availableVideos: AVAILABLE_ROULETTE_NUMBERS,
    currentRoundBets,
    totalCurrentWager,
    isManualOverride: adminSelectedRouletteWinner !== null,
    timing: ROULETTE_TIMING
  };
}

// Helper: Calculate live state for Andar Bahar
function getAndarBaharLiveState(now = Date.now()) {
  const { TOTAL_CYCLE_MS, BETTING_MS } = ANDAR_BAHAR_TIMING;
  const roundId = Math.floor(now / TOTAL_CYCLE_MS);
  const elapsed = now % TOTAL_CYCLE_MS;
  const isBetting = elapsed < BETTING_MS;
  const timeRemaining = isBetting ? (BETTING_MS - elapsed) / 1000 : (TOTAL_CYCLE_MS - elapsed) / 1000;

  // Dynamic alternating/algorithmic winning side (or manual override)
  const winningSide = adminSelectedAndarBaharWinner !== null
    ? adminSelectedAndarBaharWinner
    : (roundId % 2 === 0 ? 'ANDAR' : 'BAHAR');

  const jokerCards = ['7♠', 'K♥', 'A♦', '10♣', '9♥', 'J♠', '8♦'];
  const jokerCard = jokerCards[roundId % jokerCards.length];

  const currentRoundBets = activeAndarBaharBetsByRound.get(roundId) || [];
  const andarTotalWager = currentRoundBets.filter(b => b.side === 'ANDAR').reduce((sum, b) => sum + (Number(b.amount) || 0), 0);
  const baharTotalWager = currentRoundBets.filter(b => b.side === 'BAHAR').reduce((sum, b) => sum + (Number(b.amount) || 0), 0);

  return {
    roundId,
    phase: isBetting ? 'BETTING' : 'DEALING',
    timeRemaining: Math.max(0, Math.round(timeRemaining * 10) / 10),
    jokerCard: { display: jokerCard },
    winningSide,
    currentRoundBets,
    andarTotalWager,
    baharTotalWager,
    isManualOverride: adminSelectedAndarBaharWinner !== null
  };
}

// =========================================================================
// 1. AUTHENTICATION & USER MANAGEMENT (REAL-TIME ACCOUNTS IN MONGODB)
// =========================================================================

// User Sign-up / Registration
router.post(['/auth/register', '/auth/signup'], async (req, res) => {
  try {
    const { userId, password } = req.body || {};
    if (!userId || !password) {
      return res.status(400).json({ success: false, error: 'User ID and password are required' });
    }

    const cleanId = String(userId).trim();
    const existing = await User.findOne({ userId: cleanId });
    if (existing) {
      return res.status(400).json({ success: false, error: `Account "${cleanId}" already exists. Please log in.` });
    }

    // New user created with 0 coins until Admin allots coins!
    const user = await User.create({
      userId: cleanId,
      password: String(password).trim(),
      role: cleanId.toLowerCase() === 'admin' ? 'ADMIN' : 'USER',
      coins: cleanId.toLowerCase() === 'admin' ? 100000 : 0,
      status: 'ACTIVE'
    });

    try {
      broadcast('user_registered', {
        user: {
          id: user._id.toString(),
          userId: user.userId,
          role: user.role,
          coins: user.coins,
          status: user.status,
          createdAt: user.createdAt.toISOString()
        }
      });
    } catch (e) {}

    return res.status(201).json({
      success: true,
      message: 'Account created successfully! Admin can now allot coins.',
      user: {
        id: user._id.toString(),
        userId: user.userId,
        role: user.role,
        coins: user.coins,
        status: user.status
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// User Login
router.post(['/auth/login', '/auth'], async (req, res) => {
  try {
    const { userId = '', password = '' } = req.body || {};
    const cleanId = String(userId).trim();

    if (!cleanId) {
      return res.status(400).json({ success: false, error: 'User ID is required' });
    }

    let user = await User.findOne({ userId: cleanId });
    if (!user) {
      if (cleanId === 'admin') {
        user = await User.create({
          userId: 'admin',
          password: 'admin123',
          role: 'ADMIN',
          coins: 100000,
          status: 'ACTIVE'
        });
      } else {
        return res.status(404).json({ success: false, error: `Account "${cleanId}" not found. Please sign up!` });
      }
    }

    if (password && user.password !== password && !(cleanId === 'admin' && password === 'admin123')) {
      return res.status(401).json({ success: false, error: 'Incorrect password.' });
    }

    return res.json({
      success: true,
      user: {
        id: user._id.toString(),
        userId: user.userId,
        role: user.role,
        coins: user.coins,
        status: user.status
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Get Current Profile / Balance directly from MongoDB
router.get(['/auth', '/balance', '/me'], async (req, res) => {
  try {
    const qUserId = req.query.userId || req.headers['x-user-id'];
    let user = null;

    if (qUserId) {
      user = await User.findOne({ userId: String(qUserId).trim() });
    }

    if (!user) {
      // Return most recently updated active account or admin
      user = await User.findOne({ role: 'USER' }).sort({ updatedAt: -1 });
      if (!user) {
        user = await User.findOne().sort({ updatedAt: -1 });
      }
    }

    return res.json({
      success: true,
      coins: user ? user.coins : 0,
      user: user ? {
        id: user._id.toString(),
        userId: user.userId,
        role: user.role,
        coins: user.coins,
        status: user.status
      } : null
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/auth', (req, res) => {
  return res.json({ success: true, message: 'Logged out' });
});

// Online Presence Heartbeat (Real Authentic Count & Balance Sync)
router.post(['/presence', '/presence/ping'], async (req, res) => {
  const gameId = req.body?.gameId || 'roulette';
  const qUserId = req.body?.userId || req.headers['x-user-id'] || req.ip;
  const cleanUserId = typeof qUserId === 'string' ? qUserId.trim() : 'guest';

  recordPresence(cleanUserId, gameId, cleanUserId);

  let coins = 0;
  if (cleanUserId && cleanUserId !== 'guest') {
    const u = await User.findOne({ userId: cleanUserId });
    if (u) coins = u.coins;
  }

  const { rouletteCount, andarBaharCount } = getActiveCounts();

  return res.json({
    success: true,
    userCoins: coins,
    roulette: { count: rouletteCount },
    andarBahar: { count: andarBaharCount }
  });
});

// =========================================================================
// 2. LIVE SYNCHRONIZED ROULETTE STATE & GAME ENGINE
// =========================================================================

router.get('/roulette/live', (req, res) => {
  const rState = getRouletteLiveState(Date.now());
  const { rouletteCount } = getActiveCounts();

  return res.json({
    success: true,
    roundId: rState.roundId,
    phase: rState.phase,
    timeRemaining: rState.timeRemaining,
    winningNumber: rState.winningNumber,
    winningColor: rState.winningColor,
    neighbors: rState.neighbors,
    videoUrl: rState.videoUrl,
    availableVideos: rState.availableVideos,
    activePlayersCount: rouletteCount,
    roomBets: rState.currentRoundBets,
    timing: rState.timing
  });
});

// Post active bets for live round (DEDUCTION & VALIDATION IN MONGODB)
router.post('/roulette/live', async (req, res) => {
  try {
    const { roundId, bets = [], userId } = req.body || {};
    const totalAmount = bets.reduce((sum, b) => sum + (Number(b.amount) || 0), 0);
    const targetUserId = String(userId || req.headers['x-user-id'] || '').trim();

    if (!targetUserId) {
      return res.status(400).json({ success: false, error: 'User ID is required to place bets.' });
    }

    const user = await User.findOne({ userId: targetUserId });
    if (!user) {
      return res.status(404).json({ success: false, error: `Account "${targetUserId}" not found.` });
    }

    if (user.coins < totalAmount) {
      return res.status(400).json({
        success: false,
        error: `Insufficient coins. You have ₹${user.coins.toLocaleString()}, but bet is ₹${totalAmount.toLocaleString()}.`
      });
    }

    const balanceBefore = user.coins;
    user.coins = Math.max(0, user.coins - totalAmount);
    user.totalWagered = (user.totalWagered || 0) + totalAmount;
    user.totalGames = (user.totalGames || 0) + 1;
    if (!user.gamesBreakdown) user.gamesBreakdown = { roulette: 0, andarBahar: 0, cricket: 0 };
    user.gamesBreakdown.roulette = (user.gamesBreakdown.roulette || 0) + 1;
    await user.save();

    // Store in active memory map for Admin Dashboard Live Feed
    const formattedBets = bets.map((b, idx) => ({
      betId: b.betId || `bet_${roundId}_${Date.now()}_${idx}`,
      playerId: user.userId,
      playerName: user.userId,
      numbers: b.numbers || [],
      amount: Number(b.amount) || 0,
      label: b.label || (Array.isArray(b.numbers) && b.numbers.length === 1 ? `Pocket #${b.numbers[0]}` : 'Multi-Pocket Bet')
    }));

    const existingBets = activeRouletteBetsByRound.get(roundId) || [];
    activeRouletteBetsByRound.set(roundId, [...existingBets, ...formattedBets]);

    // Persist bets to MongoDB CasinoBet collection
    for (const fb of formattedBets) {
      try {
        await CasinoBet.create({
          betId: fb.betId,
          userId: user.userId,
          gameId: 'roulette',
          roundId,
          amount: fb.amount,
          selection: fb.numbers,
          label: fb.label,
          odds: fb.numbers.length > 0 ? Math.floor(36 / fb.numbers.length) : 36,
          status: 'PENDING',
          balanceBefore,
          balanceAfter: user.coins
        });
      } catch (err) {
        console.warn('[CasinoBet] Save warning:', err.message);
      }
    }

    // Real-time broadcast to all clients & Admin dashboard
    try {
      broadcast('user_balance_updated', { userId: user.userId, coins: user.coins });
      broadcast('roulette_bets_updated', {
        roundId,
        newBets: formattedBets,
        totalCurrentWager: (activeRouletteBetsByRound.get(roundId) || []).reduce((s, b) => s + b.amount, 0)
      });
    } catch (e) {}

    return res.json({
      success: true,
      roundId,
      newBalance: user.coins,
      totalBet: totalAmount
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Settle bets for finished round (ADDITION & PAYOUT IN MONGODB)
router.post('/roulette/settle', async (req, res) => {
  try {
    const { roundId, userId } = req.body || {};
    const rState = getRouletteLiveState(Date.now());
    const winningNumber = rState.winningNumber;
    const targetUserId = String(userId || req.headers['x-user-id'] || '').trim();

    const roundBets = activeRouletteBetsByRound.get(roundId) || [];
    let totalWager = 0;
    let totalPayout = 0;

    const userBets = roundBets.filter(b => !targetUserId || b.playerId === targetUserId);

    userBets.forEach((b) => {
      const amt = Number(b.amount) || 0;
      totalWager += amt;
      if (Array.isArray(b.numbers) && b.numbers.includes(winningNumber)) {
        const mult = Math.floor(36 / b.numbers.length);
        totalPayout += amt * mult;
      }
    });

    let currentBalance = 0;
    if (targetUserId) {
      const user = await User.findOne({ userId: targetUserId });
      if (user) {
        const won = totalPayout > 0;
        if (totalPayout > 0) {
          user.coins = (user.coins || 0) + totalPayout;
          user.totalPayout = (user.totalPayout || 0) + totalPayout;
          user.wins = (user.wins || 0) + 1;
        } else if (totalWager > 0) {
          user.losses = (user.losses || 0) + 1;
        }
        user.netPnL = (user.totalPayout || 0) - (user.totalWagered || 0);
        await user.save();
        currentBalance = user.coins;

        // Update bets in MongoDB
        await CasinoBet.updateMany(
          { userId: user.userId, gameId: 'roulette', roundId, selection: winningNumber },
          { $set: { status: 'WON', won: true, payout: totalPayout, settledAt: new Date() } }
        );
        await CasinoBet.updateMany(
          { userId: user.userId, gameId: 'roulette', roundId, selection: { $ne: winningNumber }, status: 'PENDING' },
          { $set: { status: 'LOST', won: false, payout: 0, settledAt: new Date() } }
        );

        try {
          broadcast('user_balance_updated', { userId: user.userId, coins: user.coins });
        } catch (e) {}
      }
    }

    // Record completed round in MongoDB CasinoRound
    try {
      await CasinoRound.findOneAndUpdate(
        { gameId: 'roulette', roundId },
        {
          gameId: 'roulette',
          roundId,
          winningOutcome: winningNumber,
          winningColor: rState.winningColor,
          totalWager,
          totalPayout,
          betsCount: roundBets.length,
          isManualOverride: adminSelectedRouletteWinner !== null,
          videoUrl: `/videos/roulette/${winningNumber}.mp4`,
          settledAt: new Date()
        },
        { upsert: true, new: true }
      );
    } catch (e) {}

    // Clean up memory cache for old rounds
    if (activeRouletteBetsByRound.size > 20) {
      const oldest = activeRouletteBetsByRound.keys().next().value;
      activeRouletteBetsByRound.delete(oldest);
    }

    return res.json({
      success: true,
      roundId,
      winningNumber,
      winningColor: rState.winningColor,
      wager: totalWager,
      payout: totalPayout,
      newBalance: currentBalance
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Admin: Set target winning number (Roulette)
router.post('/admin/roulette/target', (req, res) => {
  const { winningNumber } = req.body || {};
  if (winningNumber === null || winningNumber === undefined || winningNumber === 'auto') {
    adminSelectedRouletteWinner = null;
  } else {
    adminSelectedRouletteWinner = parseInt(winningNumber, 10);
  }

  // Real-time broadcast to all players & tables
  try {
    broadcast('roulette_target_updated', {
      winningNumber: adminSelectedRouletteWinner,
      videoUrl: adminSelectedRouletteWinner !== null ? `/videos/roulette/${adminSelectedRouletteWinner}.mp4` : null
    });
  } catch (e) {}

  return res.json({
    success: true,
    targetWinningNumber: adminSelectedRouletteWinner,
    videoUrl: adminSelectedRouletteWinner !== null ? `/videos/roulette/${adminSelectedRouletteWinner}.mp4` : null,
    availableVideos: AVAILABLE_ROULETTE_NUMBERS
  });
});

// Admin: Query current target winning number
router.get('/admin/roulette/target', (req, res) => {
  const rState = getRouletteLiveState(Date.now());
  return res.json({
    success: true,
    currentRoundId: rState.roundId,
    targetWinningNumber: rState.winningNumber,
    isManualOverride: adminSelectedRouletteWinner !== null,
    videoUrl: rState.videoUrl,
    neighbors: rState.neighbors,
    availableVideos: AVAILABLE_ROULETTE_NUMBERS
  });
});

// =========================================================================
// 3. ADMIN CASINO MANAGEMENT (ACCOUNTS, ALLOT COINS, LIVE REAL-TIME FEED)
// =========================================================================

// Admin: List Users with Full Real-Time Statistics from MongoDB
router.get('/admin/users', async (req, res) => {
  try {
    const allUsers = await User.find().sort({ createdAt: -1 });
    const usersList = allUsers.map((u) => ({
      id: u._id.toString(),
      userId: u.userId,
      role: u.role,
      coins: u.coins,
      status: u.status,
      createdAt: u.createdAt ? u.createdAt.toISOString() : new Date().toISOString(),
      totalGames: u.totalGames || 0,
      wins: u.wins || 0,
      losses: u.losses || 0,
      winRate: u.winRate || (u.totalGames > 0 ? Math.round(((u.wins || 0) / u.totalGames) * 100) : 0),
      totalWagered: u.totalWagered || 0,
      totalPayout: u.totalPayout || 0,
      netPnL: (u.totalPayout || 0) - (u.totalWagered || 0),
      gamesBreakdown: u.gamesBreakdown || { roulette: 0, andarBahar: 0, cricket: 0 },
      pendingRequestsCount: u.pendingRequestsCount || 0
    }));

    return res.json({
      success: true,
      users: usersList,
      totalUsers: usersList.length
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Admin: Create New User Manually with Initial Coins
router.post('/admin/users', async (req, res) => {
  try {
    const { userId, password, initialCoins = 1000 } = req.body || {};
    if (!userId || !password) {
      return res.status(400).json({ error: 'User ID and Password are required.' });
    }

    const cleanId = String(userId).trim();
    const existing = await User.findOne({ userId: cleanId });
    if (existing) {
      return res.status(400).json({ error: `User ID "${cleanId}" already exists.` });
    }

    const initAmt = Math.max(0, Number(initialCoins) || 0);
    const user = await User.create({
      userId: cleanId,
      password: String(password).trim(),
      role: 'USER',
      coins: initAmt,
      status: 'ACTIVE'
    });

    try {
      broadcast('user_registered', { user: user.toObject() });
    } catch (e) {}

    return res.json({
      success: true,
      message: `User "${cleanId}" created successfully!`,
      user: {
        id: user._id.toString(),
        userId: user.userId,
        role: user.role,
        coins: user.coins,
        status: user.status
      }
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Admin: Get Single User Details + Full History from MongoDB
router.get('/admin/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const cleanId = decodeURIComponent(userId).trim();
    const user = await User.findOne({ userId: cleanId });

    if (!user) {
      return res.status(404).json({ error: `User "${cleanId}" not found.` });
    }

    const bets = await CasinoBet.find({ userId: cleanId }).sort({ createdAt: -1 }).limit(50);
    const requests = await CoinRequest.find({ userId: cleanId }).sort({ createdAt: -1 }).limit(20);

    return res.json({
      success: true,
      user: {
        id: user._id.toString(),
        userId: user.userId,
        role: user.role,
        coins: user.coins,
        status: user.status,
        createdAt: user.createdAt.toISOString()
      },
      stats: {
        totalGames: user.totalGames || 0,
        wins: user.wins || 0,
        losses: user.losses || 0,
        winRate: user.winRate || 0,
        totalWagered: user.totalWagered || 0,
        totalPayout: user.totalPayout || 0,
        netPnL: (user.totalPayout || 0) - (user.totalWagered || 0),
        rouletteCount: user.gamesBreakdown?.roulette || 0,
        andarBaharCount: user.gamesBreakdown?.andarBahar || 0
      },
      bets: bets.map(b => ({
        id: b.betId,
        game: b.gameId,
        betAmount: b.amount,
        payout: b.payout,
        won: b.won,
        details: b.selection,
        balanceAfter: b.balanceAfter,
        createdAt: b.createdAt.toISOString()
      })),
      transactions: [
        {
          id: `tx_${Date.now()}`,
          amount: user.coins,
          balanceAfter: user.coins,
          type: 'CURRENT_BALANCE',
          note: 'Active Wallet Balance in MongoDB',
          createdAt: new Date().toISOString()
        }
      ],
      requests: requests.map(r => ({
        id: r.requestId,
        requestedAmount: r.requestedAmount,
        allocatedAmount: r.allocatedAmount,
        status: r.status,
        reason: r.reason,
        createdAt: r.createdAt.toISOString()
      }))
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Admin: Delete User
router.delete('/admin/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const cleanId = decodeURIComponent(userId).trim();
    if (cleanId === 'admin') {
      return res.status(400).json({ error: 'Cannot delete primary admin account' });
    }
    await User.deleteOne({ userId: cleanId });
    return res.json({ success: true, message: `User "${cleanId}" removed.` });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Admin: Allot Coins (REAL-TIME ALLOTMENT IN MONGODB & CLIENT BROADCAST)
router.post('/admin/allot-coins', async (req, res) => {
  try {
    const { userId, amount, note = 'Admin allotment refill' } = req.body || {};
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required.' });
    }

    const cleanId = String(userId).trim();
    const allotAmt = Number(amount) || 1000;

    let user = await User.findOne({ userId: cleanId });
    if (!user) {
      user = await User.create({
        userId: cleanId,
        password: 'password123',
        role: 'USER',
        coins: allotAmt,
        status: 'ACTIVE'
      });
    } else {
      user.coins = (user.coins || 0) + allotAmt;
      await user.save();
    }

    // Instant real-time broadcast so user's client reflects coins immediately!
    try {
      broadcast('user_balance_updated', {
        userId: cleanId,
        coins: user.coins,
        amount: allotAmt,
        note
      });
      broadcast('coins_allotted', {
        userId: cleanId,
        coins: user.coins,
        amount: allotAmt
      });
      broadcast('user_updated', { user: user.toObject() });
    } catch (e) {}

    return res.json({
      success: true,
      message: `Allocated ₹${allotAmt.toLocaleString()} Coins to user ${cleanId}!`,
      newBalance: user.coins
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Admin: List Coin Requests from MongoDB
router.get('/admin/requests', async (req, res) => {
  try {
    const requests = await CoinRequest.find().sort({ createdAt: -1 });
    return res.json({
      success: true,
      requests: requests.map(r => ({
        id: r.requestId,
        userId: r.userId,
        currentBalance: r.currentBalance,
        requestedAmount: r.requestedAmount,
        allocatedAmount: r.allocatedAmount,
        status: r.status,
        reason: r.reason,
        adminNotes: r.adminNotes,
        createdAt: r.createdAt.toISOString(),
        reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : undefined
      })),
      totalPending: requests.filter((r) => r.status === 'PENDING').length
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Admin: Approve / Reject Coin Request
router.post('/admin/requests', async (req, res) => {
  try {
    const { requestId, action, allocatedAmount, adminNotes } = req.body || {};
    const reqItem = await CoinRequest.findOne({ requestId });
    if (!reqItem) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (action === 'APPROVE') {
      const grantAmt = Number(allocatedAmount) || reqItem.requestedAmount || 1000;
      reqItem.status = 'APPROVED';
      reqItem.allocatedAmount = grantAmt;
      reqItem.adminNotes = adminNotes || 'Approved by Admin';
      reqItem.reviewedAt = new Date();
      await reqItem.save();

      const user = await User.findOneAndUpdate(
        { userId: reqItem.userId },
        { $inc: { coins: grantAmt } },
        { new: true }
      );

      if (user) {
        try {
          broadcast('user_balance_updated', {
            userId: user.userId,
            coins: user.coins,
            amount: grantAmt
          });
        } catch (e) {}
      }

      return res.json({
        success: true,
        message: `Approved ${grantAmt.toLocaleString()} coins for ${reqItem.userId}!`,
        request: reqItem
      });
    } else {
      reqItem.status = 'REJECTED';
      reqItem.adminNotes = adminNotes || 'Declined by Admin';
      reqItem.reviewedAt = new Date();
      await reqItem.save();
      return res.json({
        success: true,
        message: `Rejected coin request for ${reqItem.userId}.`,
        request: reqItem
      });
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Admin: Live Games State Monitor (NO FAKE / MOCK DATA - 100% REAL DATA)
router.get('/admin/live-games', (req, res) => {
  const rState = getRouletteLiveState(Date.now());
  const abState = getAndarBaharLiveState(Date.now());
  const { rouletteCount, andarBaharCount } = getActiveCounts();

  return res.json({
    success: true,
    roulette: {
      status: 'ONLINE',
      roundId: rState.roundId,
      timeRemaining: rState.timeRemaining,
      phase: rState.phase,
      targetWinningNumber: rState.winningNumber,
      currentWinningNumber: rState.winningNumber,
      isManualOverride: rState.isManualOverride,
      activeBetsCount: rState.currentRoundBets.length,
      totalCurrentWager: rState.totalCurrentWager,
      currentRoundBets: rState.currentRoundBets,
      onlineCount: rouletteCount,
      videoUrl: rState.videoUrl,
      explanation: rState.isManualOverride
        ? `Manual Admin Target: Ball will land on #${rState.winningNumber}.`
        : `Auto Dynamic Cycle: Ball will land on #${rState.winningNumber}.`
    },
    andarBahar: {
      status: 'ONLINE',
      roundId: abState.roundId,
      phase: abState.phase,
      timeRemaining: abState.timeRemaining,
      targetWinningSide: abState.winningSide,
      isManualOverride: abState.isManualOverride,
      jokerCard: abState.jokerCard.display,
      activeBetsCount: abState.currentRoundBets.length,
      andarTotalWager: abState.andarTotalWager,
      baharTotalWager: abState.baharTotalWager,
      currentRoundBets: abState.currentRoundBets,
      onlineCount: andarBaharCount,
      explanation: abState.isManualOverride
        ? `Manual Admin Target: Dealing will conclude on ${abState.winningSide}.`
        : `Dynamic Dealing Distribution: Outcome set to ${abState.winningSide}.`
    }
  });
});

// Query Persistent Rounds History from MongoDB
router.get('/rounds/history', async (req, res) => {
  try {
    const gameId = req.query.gameId || 'roulette';
    const limit = Math.min(50, Math.max(5, parseInt(req.query.limit, 10) || 20));
    const history = await CasinoRound.find({ gameId }).sort({ settledAt: -1 }).limit(limit);
    return res.json({
      success: true,
      gameId,
      history
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// 4. ANDAR BAHAR & CASINO PLAY ROUTES
// =========================================================================

router.get('/andar-bahar/live', (req, res) => {
  const abState = getAndarBaharLiveState(Date.now());
  const { andarBaharCount } = getActiveCounts();

  return res.json({
    success: true,
    roundId: abState.roundId,
    phase: abState.phase,
    timeRemaining: abState.timeRemaining,
    jokerCard: abState.jokerCard,
    winningSide: abState.phase === 'BETTING' ? null : abState.winningSide,
    activePlayersCount: andarBaharCount,
    andarTotalWager: abState.andarTotalWager,
    baharTotalWager: abState.baharTotalWager,
    currentRoundBets: abState.currentRoundBets
  });
});

// Generic Play Action (deducts/adds user coins in MongoDB)
router.post('/play', async (req, res) => {
  try {
    const { betAmount = 100, userId } = req.body || {};
    const amt = Number(betAmount) || 100;
    const targetUserId = userId || req.headers['x-user-id'];

    if (!targetUserId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const user = await User.findOne({ userId: targetUserId });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.coins < amt) {
      return res.status(400).json({ error: 'Insufficient coins! Request coins from Admin.' });
    }

    const win = Math.random() > 0.48;
    const payout = win ? Math.floor(amt * 1.95) : 0;
    const delta = payout - amt;

    user.coins += delta;
    user.totalWagered = (user.totalWagered || 0) + amt;
    user.totalPayout = (user.totalPayout || 0) + payout;
    if (win) user.wins = (user.wins || 0) + 1;
    else user.losses = (user.losses || 0) + 1;
    user.totalGames = (user.totalGames || 0) + 1;
    user.netPnL = (user.totalPayout || 0) - (user.totalWagered || 0);
    await user.save();

    try {
      broadcast('user_balance_updated', { userId: user.userId, coins: user.coins });
    } catch (e) {}

    return res.json({
      success: true,
      win,
      payout,
      newBalance: user.coins
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// User Coin Request (Persistent in MongoDB)
router.post('/user/request-coins', async (req, res) => {
  try {
    const { amount = 5000, reason = 'Account refill request', userId } = req.body || {};
    const cleanId = String(userId || req.headers['x-user-id'] || 'admin').trim();

    const user = await User.findOne({ userId: cleanId });

    const newReq = await CoinRequest.create({
      requestId: `req_${Date.now()}`,
      userId: cleanId,
      currentBalance: user ? user.coins : 0,
      requestedAmount: Number(amount) || 5000,
      status: 'PENDING',
      reason
    });

    try {
      broadcast('coin_request_created', { request: newReq.toObject() });
    } catch (e) {}

    return res.json({
      success: true,
      message: 'Coin request submitted to Admin successfully!',
      request: newReq
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
