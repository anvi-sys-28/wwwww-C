/**
 * Live Synchronized European Roulette Engine
 * 
 * Features:
 * 1. Synchronized Wall-Clock Live Rounds (all clients see exact same phase, timer, and spin in sync).
 * 2. 15-second active betting window -> Automatic bet lock ("BETS CLOSED").
 * 3. 15.0-second suspenseful, slow-decelerating 3D wheel & bouncing ball animation.
 * 4. 6.0-second settlement & celebratory payout reveal.
 * 5. Fair outcome: every pocket is equally likely and bets do not affect where the ball lands. The house edge
 *    comes only from the payout table (the single zero). The server draws it from a secret per-round seed and
 *    reveals it once betting closes. Bet tallies (counts, least chosen, unchosen) are kept for display only.
 */

import { EUROPEAN_NUMBERS } from './rouletteEngine';

export interface RoomPlayerBet {
  playerId: string;
  playerName: string;
  avatarColor: string;
  numbers: number[];
  amount: number;
  label: string;
}

export interface LiveRoundInfo {
  roundId: number;
  phase: 'betting' | 'spinning' | 'settled';
  timeRemaining: number;       // Seconds remaining in current phase (e.g. 4.2s)
  phaseProgress: number;       // 0.0 to 1.0 (exact sub-millisecond progress)
  elapsedInPhase: number;      // Seconds elapsed in current phase
  bettingDuration: number;     // 15.0 seconds
  spinDuration: number;        // 15.0 seconds
  settledDuration: number;     // 6.0 seconds
  totalCycleDuration: number;  // 36.0 seconds
  winningNumber: number;
  winningPocketIndex: number;
  numberBetCounts: Record<number, number>;
  numberBetAmounts: Record<number, number>;
  leastChosenNumbers: number[];
  unchosenNumbers: number[];
  roomBets: RoomPlayerBet[];
  activePlayersCount: number;
}

export const LIVE_TIMING = {
  BETTING_MS: 18000,     // 18.0s betting window
  SPINNING_MS: 28000,    // 28.0s (2.8s BETS CLOSED + ~25s number video)
  SETTLED_MS: 6000,      // 6.0s settled (start.mp4 plays here to bridge round seamlessly)
  TOTAL_CYCLE_MS: 52000, // 52.0s total cycle
  // Bets posted at the betting -> spinning switch are accepted for this long after it, for network latency.
  // The server reveals the outcome only once betting has closed.
  BETS_CLOSE_MS: 18000,
};

/** A uniform draw in [0, 1) per salt, fixed for the round. The server passes one keyed by a secret. */
export type RoundRandom = (salt: number) => number;

/**
 * Deterministic pseudo-random generator seeded by roundId and optional salt
 */
function seededRandom(seed: number, salt: number = 0): number {
  const x = Math.sin(seed * 9301 + salt * 49297 + 233280) * 10000;
  return x - Math.floor(x);
}

/**
 * Real room bets formatted from active player sessions
 */
export function getSimulatedRoomBets(_roundId: number): RoomPlayerBet[] {
  // Returns empty by default; real multiplayer bets are populated by API and active player state
  return [];
}

/**
 * Draws the winning number (uniform over 0-36) and tallies the bets on each number
 */
export function computeRouletteOutcome(
  roundId: number,
  allBets: { numbers: number[]; amount: number }[],
  random: RoundRandom = (salt) => seededRandom(roundId, salt)
): {
  winningNumber: number;
  betCounts: Record<number, number>;
  betAmounts: Record<number, number>;
  leastChosenNumbers: number[];
  unchosenNumbers: number[];
} {
  const betCounts: Record<number, number> = {};
  const betAmounts: Record<number, number> = {};

  for (let i = 0; i <= 36; i++) {
    betCounts[i] = 0;
    betAmounts[i] = 0;
  }

  for (const b of allBets) {
    for (const num of b.numbers) {
      if (num >= 0 && num <= 36) {
        betCounts[num] = (betCounts[num] || 0) + 1;
        betAmounts[num] = (betAmounts[num] || 0) + b.amount;
      }
    }
  }

  // 1. Identify unchosen numbers (count = 0)
  const unchosenNumbers: number[] = [];
  const chosenNumbers: number[] = [];

  for (let i = 0; i <= 36; i++) {
    if (betCounts[i] === 0) {
      unchosenNumbers.push(i);
    } else {
      chosenNumbers.push(i);
    }
  }

  // 2. Identify least-chosen numbers among those that were actually chosen
  let leastChosenNumbers: number[] = [];
  if (chosenNumbers.length > 0) {
    const minChosenCount = Math.min(...chosenNumbers.map((n) => betCounts[n]));
    leastChosenNumbers = chosenNumbers.filter((n) => betCounts[n] === minChosenCount);
  }

  // 3. Fair draw: the bets above are not consulted. A rule that favours chosen or unchosen numbers makes a
  //    player alone in a round always win or always lose.
  const winningNumber = Math.min(Math.floor(random(42) * 37), 36);

  return {
    winningNumber,
    betCounts,
    betAmounts,
    leastChosenNumbers,
    unchosenNumbers,
  };
}

/**
 * Computes the synchronized state of the live roulette cycle for any given timestamp
 */
export function getLiveRoundState(
  nowMs: number = Date.now(),
  localPlayerBets: { numbers: number[]; amount: number }[] = [],
  roomBetsInput?: RoomPlayerBet[],
  random?: RoundRandom
): LiveRoundInfo {
  const roundId = Math.floor(nowMs / LIVE_TIMING.TOTAL_CYCLE_MS);
  const cycleOffset = nowMs % LIVE_TIMING.TOTAL_CYCLE_MS;

  // Determine current phase
  let phase: 'betting' | 'spinning' | 'settled';
  let timeRemainingMs = 0;
  let elapsedInPhaseMs = 0;
  let phaseTotalMs = 0;

  if (cycleOffset < LIVE_TIMING.BETTING_MS) {
    // Phase 1: BETTING (15 seconds)
    phase = 'betting';
    elapsedInPhaseMs = cycleOffset;
    timeRemainingMs = LIVE_TIMING.BETTING_MS - cycleOffset;
    phaseTotalMs = LIVE_TIMING.BETTING_MS;
  } else if (cycleOffset < LIVE_TIMING.BETTING_MS + LIVE_TIMING.SPINNING_MS) {
    // Phase 2: SPINNING (15.0 seconds)
    phase = 'spinning';
    elapsedInPhaseMs = cycleOffset - LIVE_TIMING.BETTING_MS;
    timeRemainingMs = LIVE_TIMING.BETTING_MS + LIVE_TIMING.SPINNING_MS - cycleOffset;
    phaseTotalMs = LIVE_TIMING.SPINNING_MS;
  } else {
    // Phase 3: SETTLED (6.0 seconds)
    phase = 'settled';
    elapsedInPhaseMs = cycleOffset - (LIVE_TIMING.BETTING_MS + LIVE_TIMING.SPINNING_MS);
    timeRemainingMs = LIVE_TIMING.TOTAL_CYCLE_MS - cycleOffset;
    phaseTotalMs = LIVE_TIMING.SETTLED_MS;
  }

  const phaseProgress = Math.min(Math.max(elapsedInPhaseMs / phaseTotalMs, 0), 1.0);

  // Combine room bets + local player bets to calculate outcome
  const roomBets = roomBetsInput || [];
  const combinedBets = [
    ...roomBets.map((rb) => ({ numbers: rb.numbers, amount: rb.amount })),
    ...localPlayerBets,
  ];

  const outcome = computeRouletteOutcome(roundId, combinedBets, random);
  const pocketIndex = EUROPEAN_NUMBERS.indexOf(outcome.winningNumber);

  return {
    roundId,
    phase,
    timeRemaining: Math.max(0, parseFloat((timeRemainingMs / 1000).toFixed(1))),
    phaseProgress,
    elapsedInPhase: parseFloat((elapsedInPhaseMs / 1000).toFixed(2)),
    bettingDuration: LIVE_TIMING.BETTING_MS / 1000,
    spinDuration: LIVE_TIMING.SPINNING_MS / 1000,
    settledDuration: LIVE_TIMING.SETTLED_MS / 1000,
    totalCycleDuration: LIVE_TIMING.TOTAL_CYCLE_MS / 1000,
    winningNumber: outcome.winningNumber,
    winningPocketIndex: pocketIndex >= 0 ? pocketIndex : 0,
    numberBetCounts: outcome.betCounts,
    numberBetAmounts: outcome.betAmounts,
    leastChosenNumbers: outcome.leastChosenNumbers,
    unchosenNumbers: outcome.unchosenNumbers,
    roomBets,
    activePlayersCount: Math.max(1, roomBets.length + (localPlayerBets.length > 0 ? 1 : 0)),
  };
}
