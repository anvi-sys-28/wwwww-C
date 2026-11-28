import { calculateWinProbability } from '../analytics/win-probability.js';
import { FORMAT_PROFILES, clamp, normalCdf, probOver, projectInningsTotal, projectOverRuns, toHalfLine } from './pricing.js';
import type { MlPrediction } from './mlPredictor.js';
import type { BettingSnapshot, InningsSnapshot, MarketEvaluation, MarketSpec, MarketType, Side } from './types.js';

/**
 * Market catalogue: which markets exist for a match, how they are priced and
 * how they settle — all derived purely from a BettingSnapshot.
 *
 * Deliberately NOT offered: per-delivery markets ("runs off the next ball").
 * None of the feeds here signal "ball in flight", and with polling the result
 * of a delivery is usually known (on TV) before we see it, so such a market
 * can't be suspended in time. Over markets are the finest granularity, and
 * only when the provider sends ball-by-ball data.
 */

// Outcomes with a model probability above this are not worth offering.
const RESULT_IMMINENT_PROB = 0.985;

export interface MarketRowLike {
  marketKey: string;
  marketType: string;
  inningsNumber: number | null;
  overNumber: number | null;
  targetValue: number | null;
}

export interface EvalContext {
  now: number;
  prematchCloseMs: number;
  preMatchProbA: number | null; // historical prior for TEAM_A, null => 50/50
  ml: MlPrediction | null;
  mlWeight: number;
}

function teamFor(s: BettingSnapshot, side: Side | null) {
  return side === 'TEAM_A' ? s.teamA : side === 'TEAM_B' ? s.teamB : null;
}

function currentInnings(s: BettingSnapshot): InningsSnapshot | null {
  const last = s.innings[s.innings.length - 1];
  return last && !last.isComplete ? last : null;
}

function chaseTarget(s: BettingSnapshot): number | null {
  const first = s.innings[0];
  return first?.isComplete ? first.runs + 1 : null;
}

function overOrImminent(pOver: number): MarketEvaluation {
  const probs = { OVER: pOver, UNDER: 1 - pOver };
  return Math.max(pOver, 1 - pOver) > RESULT_IMMINENT_PROB
    ? { action: 'SUSPEND', reason: 'RESULT_IMMINENT', probs }
    : { action: 'OPEN', probs };
}

// ---------------------------------------------------------------------------
// Specs (what should exist right now)
// ---------------------------------------------------------------------------

function inningsRunsLine(s: BettingSnapshot, inningsNumber: number): number {
  const profile = FORMAT_PROFILES[s.format];
  const inn = s.innings[inningsNumber - 1];
  const progress = inn ? { runs: inn.runs, wickets: inn.wickets, balls: inn.balls } : { runs: 0, wickets: 0, balls: 0 };
  const { mean } = projectInningsTotal(progress, profile);
  const target = inningsNumber === 2 ? chaseTarget(s) : null;
  // A chase stops at the target. Keep the line clearly below it, otherwise the market is
  // just a duplicate of Match Winner.
  const capped = target !== null ? Math.min(mean, target - Math.max(10, Math.round(0.07 * target))) : mean;
  return toHalfLine(Math.max(capped, progress.runs));
}

export function marketSpecs(s: BettingSnapshot, now: number, prematchCloseMs: number): MarketSpec[] {
  if (s.status !== 'upcoming' && s.status !== 'live') return [];
  const specs: MarketSpec[] = [];
  const teams = [
    { outcome: 'TEAM_A', label: s.teamA.name },
    { outcome: 'TEAM_B', label: s.teamB.name },
  ];

  specs.push({ marketKey: 'MATCH_WINNER', marketType: 'MATCH_WINNER', name: 'Match Winner', sortOrder: 0, outcomes: teams });

  if (s.status === 'upcoming' && !s.tossWinner && now < s.startTime - prematchCloseMs) {
    specs.push({
      marketKey: 'TOSS_WINNER',
      marketType: 'TOSS_WINNER',
      name: 'Toss Winner',
      description: 'Closes before the toss',
      sortOrder: 5,
      outcomes: teams,
    });
  }

  const first = s.innings[0];
  if (!first || !first.isComplete) {
    const line = inningsRunsLine(s, 1);
    const batting = teamFor(s, first?.battingSide ?? null);
    specs.push({
      marketKey: 'INN1_RUNS',
      marketType: 'INNINGS_RUNS',
      name: '1st Innings Runs',
      description: batting ? `${batting.name} total` : 'Total runs scored in the 1st innings',
      inningsNumber: 1,
      targetValue: line,
      sortOrder: 10,
      outcomes: [
        { outcome: 'OVER', label: `Over ${line}` },
        { outcome: 'UNDER', label: `Under ${line}` },
      ],
    });
  }

  const second = s.innings[1];
  if (s.status === 'live' && first?.isComplete && (!second || !second.isComplete)) {
    const line = inningsRunsLine(s, 2);
    const batting = teamFor(s, second?.battingSide ?? (first.battingSide === 'TEAM_A' ? 'TEAM_B' : first.battingSide ? 'TEAM_A' : null));
    specs.push({
      marketKey: 'INN2_RUNS',
      marketType: 'INNINGS_RUNS',
      name: '2nd Innings Runs',
      description: `${batting ? `${batting.name} total` : 'Total runs'} (target ${first.runs + 1})`,
      inningsNumber: 2,
      targetValue: line,
      sortOrder: 20,
      outcomes: [
        { outcome: 'OVER', label: `Over ${line}` },
        { outcome: 'UNDER', label: `Under ${line}` },
      ],
    });
  }

  const inn = currentInnings(s);
  if (s.status === 'live' && s.balls && inn) {
    const legal = inn.balls;
    const nextOver = Math.floor(legal / 6) + 2; // 1-indexed: the over after the one in progress
    const maxOvers = s.ballsPerInnings / 6;
    // Only while at least two legal balls of the preceding over are still to come.
    if (legal % 6 <= 4 && nextOver <= maxOvers) {
      const { mean } = projectOverRuns(inn, FORMAT_PROFILES[s.format]);
      const line = toHalfLine(mean);
      const batting = teamFor(s, inn.battingSide);
      specs.push({
        marketKey: `INN${inn.inningsNumber}_OVER_${nextOver}_RUNS`,
        marketType: 'OVER_RUNS',
        name: `Over ${nextOver} Runs`,
        description: `${batting ? `${batting.name}, ` : ''}runs off over ${nextOver} incl. extras`,
        inningsNumber: inn.inningsNumber,
        overNumber: nextOver,
        targetValue: line,
        sortOrder: 30,
        outcomes: [
          { outcome: 'OVER', label: `Over ${line}` },
          { outcome: 'UNDER', label: `Under ${line}` },
        ],
      });
    }
  }

  return specs;
}

// ---------------------------------------------------------------------------
// Evaluation (price / suspend / settle)
// ---------------------------------------------------------------------------

function evaluateMatchWinner(s: BettingSnapshot, ctx: EvalContext): MarketEvaluation {
  if (s.status === 'completed' || s.status === 'abandoned') {
    if (s.winner) return { action: 'SETTLE', winningOutcome: s.winner, note: `${teamFor(s, s.winner)!.name} won` };
    if (s.noResult) return { action: 'VOID', note: 'No winner (tie / no result / abandoned)' };
    return { action: 'SUSPEND', reason: 'AWAITING_RESULT' };
  }

  const prior = ctx.preMatchProbA ?? 0.5;
  if (s.status === 'upcoming') {
    if (ctx.now >= s.startTime) return { action: 'SUSPEND', reason: 'PREMATCH_CLOSED', probs: { TEAM_A: prior, TEAM_B: 1 - prior } };
    return { action: 'OPEN', probs: { TEAM_A: prior, TEAM_B: 1 - prior } };
  }

  // Live. Work out who is batting in which innings.
  const first = s.innings[0];
  if (!first) return { action: 'OPEN', probs: { TEAM_A: prior, TEAM_B: 1 - prior } };
  const second = s.innings[1];
  const chasing = first.isComplete;
  const battingSide: Side | null = chasing
    ? second?.battingSide ?? (first.battingSide ? (first.battingSide === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A') : null)
    : first.battingSide;
  if (!battingSide) return { action: 'SUSPEND', reason: 'DATA_UNAVAILABLE' };

  const inn = chasing ? second ?? { runs: 0, wickets: 0, balls: 0 } : first;
  const resource = calculateWinProbability({
    format: s.format,
    inningsNumber: chasing ? 2 : 1,
    teamAId: 'TEAM_A',
    teamAName: s.teamA.name,
    teamBId: 'TEAM_B',
    teamBName: s.teamB.name,
    battingTeamId: battingSide,
    runs: inn.runs,
    wickets: inn.wickets,
    balls: inn.balls,
    targetRuns: chasing ? first.runs + 1 : undefined,
    totalOvers: s.ballsPerInnings / 6,
  });
  let pA = resource.teamAProb / 100;

  if (ctx.ml && chasing) {
    const mlA = ctx.ml.battingSide === 'TEAM_A' ? ctx.ml.battingWinProb : 1 - ctx.ml.battingWinProb;
    pA = ctx.mlWeight * mlA + (1 - ctx.mlWeight) * pA;
  }

  // Early in the 1st innings the resource model knows little; lean on the prior.
  if (!chasing) {
    const progress = clamp(first.balls / s.ballsPerInnings, 0, 1);
    pA = progress * pA + (1 - progress) * (0.5 * pA + 0.5 * prior);
  }

  const probs = { TEAM_A: pA, TEAM_B: 1 - pA };
  return Math.max(pA, 1 - pA) > RESULT_IMMINENT_PROB
    ? { action: 'SUSPEND', reason: 'RESULT_IMMINENT', probs }
    : { action: 'OPEN', probs };
}

function evaluateToss(s: BettingSnapshot, ctx: EvalContext): MarketEvaluation {
  if (s.tossWinner) return { action: 'SETTLE', winningOutcome: s.tossWinner, note: `${teamFor(s, s.tossWinner)!.name} won the toss` };
  if (s.status === 'abandoned' || s.status === 'completed') return { action: 'VOID', note: 'Toss result unavailable' };
  if (s.status === 'live') return { action: 'SUSPEND', reason: 'AWAITING_RESULT' };
  const probs = { TEAM_A: 0.5, TEAM_B: 0.5 };
  if (ctx.now >= s.startTime - ctx.prematchCloseMs) return { action: 'SUSPEND', reason: 'PREMATCH_CLOSED', probs };
  return { action: 'OPEN', probs };
}

function evaluateInningsRuns(m: MarketRowLike, s: BettingSnapshot, ctx: EvalContext): MarketEvaluation {
  const n = m.inningsNumber ?? 1;
  const line = m.targetValue ?? 0;
  const inn = s.innings[n - 1];

  if (inn && inn.runs > line) {
    return { action: 'SETTLE', winningOutcome: 'OVER', note: `Innings ${n} passed ${line} (${inn.runs})` };
  }
  if (inn?.isComplete) {
    return { action: 'SETTLE', winningOutcome: 'UNDER', note: `Innings ${n} finished on ${inn.runs}` };
  }
  if (s.status === 'completed' || s.status === 'abandoned') {
    return { action: 'VOID', note: `Innings ${n} was not completed` };
  }

  const profile = FORMAT_PROFILES[s.format];
  const progress = inn ? { runs: inn.runs, wickets: inn.wickets, balls: inn.balls } : { runs: 0, wickets: 0, balls: 0 };
  const { mean, sd } = projectInningsTotal(progress, profile);
  let pOver = probOver(line, mean, sd);

  // In a chase, a win always clears the line, so P(Over) must be priced off the Match Winner
  // probability; two independent models here would let "win + Under" arbitrage the book.
  const target = n === 2 ? chaseTarget(s) : null;
  const first = s.innings[0];
  const chasingSide = inn?.battingSide ?? (first?.battingSide ? (first.battingSide === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A') : null);
  if (target !== null && line < target && chasingSide) {
    const mw = evaluateMatchWinner(s, ctx);
    if ((mw.action === 'OPEN' || mw.action === 'SUSPEND') && mw.probs) {
      const pWin = mw.probs[chasingSide];
      const pBelowTarget = normalCdf(target - 0.5, mean, sd);
      const pOverIfLost = pBelowTarget > 1e-6 ? clamp((pBelowTarget - normalCdf(line, mean, sd)) / pBelowTarget, 0, 1) : 0;
      pOver = pWin + (1 - pWin) * pOverIfLost;
    }
  }
  if (s.status === 'upcoming' && ctx.now >= s.startTime) {
    return { action: 'SUSPEND', reason: 'PREMATCH_CLOSED', probs: { OVER: pOver, UNDER: 1 - pOver } };
  }
  return overOrImminent(pOver);
}

function evaluateOverRuns(m: MarketRowLike, s: BettingSnapshot): MarketEvaluation {
  const n = m.inningsNumber ?? 1;
  const over = m.overNumber ?? 1;
  const line = m.targetValue ?? 0;
  const inn = s.innings[n - 1];

  if (s.status === 'abandoned') return { action: 'VOID', note: 'Match abandoned' };
  if (!s.balls) {
    return s.status === 'completed'
      ? { action: 'VOID', note: 'Ball-by-ball data unavailable' }
      : { action: 'SUSPEND', reason: 'DATA_UNAVAILABLE' };
  }
  if (!inn) return { action: 'SUSPEND', reason: 'DATA_UNAVAILABLE' };

  const overBalls = s.balls.filter((b) => b.inningsNumber === n && b.over === over - 1);
  const runs = overBalls.reduce((acc, b) => acc + b.runs, 0);
  const legalSeen = overBalls.filter((b) => b.legal).length;
  const overComplete = inn.balls >= over * 6;

  if (runs > line) return { action: 'SETTLE', winningOutcome: 'OVER', note: `Over ${over}: ${runs} runs` };
  if (overComplete) {
    return legalSeen >= 6
      ? { action: 'SETTLE', winningOutcome: 'UNDER', note: `Over ${over}: ${runs} runs` }
      : { action: 'VOID', note: `Incomplete ball data for over ${over}` };
  }
  if (inn.isComplete || s.status === 'completed') return { action: 'VOID', note: `Over ${over} was not completed` };

  const { mean, sd } = projectOverRuns(inn, FORMAT_PROFILES[s.format]);
  // Mid-over, condition on what has already been scored and the legal balls left.
  const ballsLeft = Math.max(0, 6 - legalSeen) / 6;
  const pOver = probOver(line - runs, mean * ballsLeft, Math.max(0.5, sd * Math.sqrt(ballsLeft)));
  const probs = { OVER: pOver, UNDER: 1 - pOver };
  if (inn.balls > (over - 1) * 6 || overBalls.length > 0) return { action: 'SUSPEND', reason: 'OVER_IN_PROGRESS', probs };
  if (inn.balls >= (over - 1) * 6 - 1) return { action: 'SUSPEND', reason: 'OVER_STARTING', probs };
  return { action: 'OPEN', probs };
}

export function evaluateMarket(m: MarketRowLike, s: BettingSnapshot, ctx: EvalContext): MarketEvaluation {
  switch (m.marketType as MarketType) {
    case 'MATCH_WINNER':
      return evaluateMatchWinner(s, ctx);
    case 'TOSS_WINNER':
      return evaluateToss(s, ctx);
    case 'INNINGS_RUNS':
      return evaluateInningsRuns(m, s, ctx);
    case 'OVER_RUNS':
      return evaluateOverRuns(m, s);
    default:
      return { action: 'SUSPEND', reason: 'DATA_UNAVAILABLE' };
  }
}
