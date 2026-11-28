/**
 * Pure pricing math for cricket markets. No I/O here — everything is
 * deterministic so it can be unit tested and reasoned about in isolation.
 */

export const MIN_DECIMAL_ODDS = 1.01;
export const MAX_DECIMAL_ODDS = 101;

// Probabilities are clamped into this band before pricing so a model glitch
// can never produce a 0% / 100% price.
export const MIN_PROB = 0.01;
export const MAX_PROB = 0.99;

export interface PricingConfig {
  margin: number; // total overround, e.g. 0.05 => implied probabilities sum to 1.05
  liabilityScale: number; // net exposure (coins) at which skew saturates
  maxSkew: number; // max relative shift of an outcome's implied probability
}

export function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

/** Abramowitz–Stegun 7.1.26 erf approximation (|error| < 1.5e-7). */
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-ax * ax);
  return sign * y;
}

export function normalCdf(x: number, mean = 0, sd = 1): number {
  if (sd <= 0) return x >= mean ? 1 : 0;
  return 0.5 * (1 + erf((x - mean) / (sd * Math.SQRT2)));
}

/** P(X > line) for X ~ N(mean, sd). Lines are x.5 so no continuity correction is needed. */
export function probOver(line: number, mean: number, sd: number): number {
  return 1 - normalCdf(line, mean, sd);
}

/** Lines always end in .5 so an Over/Under market can never push. */
export function toHalfLine(x: number): number {
  return Math.floor(x) + 0.5;
}

/** Bill James log5: P(A beats B) from each side's overall win rate. */
export function log5(winRateA: number, winRateB: number): number {
  const a = clamp(winRateA, 0.05, 0.95);
  const b = clamp(winRateB, 0.05, 0.95);
  return (a * (1 - b)) / (a * (1 - b) + b * (1 - a));
}

export function normalize(probs: number[]): number[] {
  const clamped = probs.map((p) => clamp(Number.isFinite(p) ? p : 0.5, MIN_PROB, MAX_PROB));
  const sum = clamped.reduce((a, b) => a + b, 0);
  return clamped.map((p) => p / sum);
}

/** Round odds down to 2dp (always in the house's favour) and keep them inside the ladder. */
export function roundOdds(odds: number): number {
  const floored = Math.floor(odds * 100 + 1e-9) / 100;
  return clamp(floored, MIN_DECIMAL_ODDS, MAX_DECIMAL_ODDS);
}

/**
 * Convert true probabilities into offered decimal odds.
 *
 * 1. Proportional overround: implied_i = p_i * (1 + margin).
 * 2. Liability skew: if the house loses money when outcome i wins (positive
 *    exposure), its implied probability is pushed up (price shortened) and the
 *    other side's is pushed down, steering new money towards the balanced side.
 * 3. Re-normalise so the book still sums to exactly (1 + margin).
 *
 * `exposures[i]` = total payout owed if outcome i wins minus total stakes held
 * on the market (i.e. the house's net loss in that scenario).
 */
export function priceOutcomes(probs: number[], exposures: number[], cfg: PricingConfig): number[] {
  const p = normalize(probs);
  const book = 1 + cfg.margin;
  const skewed = p.map((pi, i) => {
    const s = clamp((exposures[i] ?? 0) / cfg.liabilityScale, -1, 1) * cfg.maxSkew;
    return pi * (1 + s);
  });
  const sum = skewed.reduce((a, b) => a + b, 0);
  return skewed.map((q) => roundOdds(1 / ((q / sum) * book)));
}

// ---------------------------------------------------------------------------
// Runs models
// ---------------------------------------------------------------------------

export interface FormatProfile {
  ballsPerInnings: number;
  baseRunsPerBall: number; // long-run scoring rate for the format
  sdPerBall: number; // per-ball scoring standard deviation
  modelUncertainty: number; // extra relative sd on the projection itself
}

export const FORMAT_PROFILES: Record<'T20' | 'ODI', FormatProfile> = {
  T20: { ballsPerInnings: 120, baseRunsPerBall: 8.2 / 6, sdPerBall: 1.25, modelUncertainty: 0.13 },
  ODI: { ballsPerInnings: 300, baseRunsPerBall: 5.6 / 6, sdPerBall: 1.05, modelUncertainty: 0.11 },
};

export interface InningsProgress {
  runs: number;
  wickets: number;
  balls: number; // legal balls faced so far
}

/**
 * Scoring rate expected for the rest of the innings: blends the current run
 * rate with the format baseline (trusting current form more as the innings
 * matures) and adjusts for wickets in hand vs. a typical innings at this stage.
 */
export function expectedRunsPerBall(progress: InningsProgress, profile: FormatProfile): number {
  const { runs, wickets, balls } = progress;
  const stage = clamp(balls / profile.ballsPerInnings, 0, 1);
  const currentRpb = balls > 0 ? runs / balls : profile.baseRunsPerBall;
  const formWeight = balls >= 12 ? clamp(0.3 + stage * 0.5, 0.3, 0.75) : 0;
  const blended = formWeight * currentRpb + (1 - formWeight) * profile.baseRunsPerBall;

  // A typical side has lost ~7 wickets by the end of its innings.
  const typicalWickets = 7 * stage;
  const wicketAdj = clamp(1 + 0.07 * (typicalWickets - wickets), 0.45, 1.25);
  return blended * wicketAdj;
}

/** Distribution of the innings' final total, given progress so far. */
export function projectInningsTotal(
  progress: InningsProgress,
  profile: FormatProfile
): { mean: number; sd: number } {
  const remaining = Math.max(0, profile.ballsPerInnings - progress.balls);
  if (remaining === 0 || progress.wickets >= 10) {
    return { mean: progress.runs, sd: 0 };
  }
  const remainingMean = remaining * expectedRunsPerBall(progress, profile);
  const sd = Math.sqrt(
    remaining * profile.sdPerBall ** 2 + (profile.modelUncertainty * remainingMean) ** 2
  );
  return { mean: progress.runs + remainingMean, sd };
}

/** Distribution of runs (including extras) in a single upcoming over. */
export function projectOverRuns(progress: InningsProgress, profile: FormatProfile): { mean: number; sd: number } {
  const mean = 6 * expectedRunsPerBall(progress, profile);
  const sd = Math.max(2.4, Math.sqrt(6) * profile.sdPerBall * 1.15);
  return { mean, sd };
}
