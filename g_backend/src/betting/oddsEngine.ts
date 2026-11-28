import { config } from '../config.js';
import { redis, RedisKeys } from '../redis.js';
import { priceOutcomes } from './pricing.js';
import type { MarketType } from './types.js';

/**
 * Odds & liability engine.
 *
 * - True probabilities come from the market catalogue (markets.ts), which
 *   blends the resource-based win-probability engine with the IPL ML model.
 * - Liabilities (stake and payout owed per outcome) are tracked in a Redis
 *   hash per market for fast reads. Postgres (CricketOdds.totalStaked /
 *   liability, updated inside the bet transaction) is the durable source of
 *   truth: the engine re-syncs the Redis mirror from it whenever they diverge.
 * - Offered price = true probability + house margin, skewed away from the
 *   outcome the house is most exposed on.
 */

export interface LiabilityRow {
  outcome: string;
  totalStaked: number;
  liability: number;
}

export interface OutcomeExposure {
  staked: number;
  payout: number;
}

const LIABILITY_TTL_SECONDS = 7 * 24 * 3600;

// Only increments when the hash already exists, so a partially-populated hash
// (which would under-report other outcomes) can never be created here.
const INCR_IF_EXISTS = `
if redis.call('EXISTS', KEYS[1]) == 1 then
  redis.call('HINCRBY', KEYS[1], ARGV[1], ARGV[2])
  redis.call('HINCRBY', KEYS[1], ARGV[3], ARGV[4])
  return 1
end
return 0`;

export function marginFor(marketType: MarketType | string, inPlay: boolean): number {
  if (marketType === 'OVER_RUNS') return config.BETTING_MARGIN_OVER;
  return inPlay ? config.BETTING_MARGIN_INPLAY : config.BETTING_MARGIN_PREMATCH;
}

export async function recordBetLiability(marketId: string, outcome: string, stake: number, payout: number): Promise<void> {
  try {
    await redis.eval(INCR_IF_EXISTS, 1, RedisKeys.cricketLiability(marketId), `stake:${outcome}`, stake, `payout:${outcome}`, payout);
  } catch (err: any) {
    console.warn('[OddsEngine] Liability cache increment failed (DB remains authoritative):', err.message);
  }
}

export async function clearLiability(marketId: string): Promise<void> {
  await redis.del(RedisKeys.cricketLiability(marketId)).catch(() => {});
}

function fromRows(rows: LiabilityRow[]): Record<string, OutcomeExposure> {
  return Object.fromEntries(rows.map((r) => [r.outcome, { staked: r.totalStaked, payout: r.liability }]));
}

/** Read exposures from Redis; fall back to (and re-seed from) the DB rows on a miss or drift. */
export async function getLiabilities(marketId: string, rows: LiabilityRow[]): Promise<Record<string, OutcomeExposure>> {
  const key = RedisKeys.cricketLiability(marketId);
  const truth = fromRows(rows);
  try {
    const cached = await redis.hgetall(key);
    const inSync =
      Object.keys(cached).length > 0 &&
      rows.every(
        (r) => Number(cached[`stake:${r.outcome}`]) === r.totalStaked && Number(cached[`payout:${r.outcome}`]) === r.liability
      );
    if (!inSync && rows.length > 0) {
      const fields: Record<string, string> = {};
      for (const r of rows) {
        fields[`stake:${r.outcome}`] = String(r.totalStaked);
        fields[`payout:${r.outcome}`] = String(r.liability);
      }
      await redis.multi().del(key).hset(key, fields).expire(key, LIABILITY_TTL_SECONDS).exec();
    }
  } catch {
    // Redis down: DB values are already in hand.
  }
  return truth;
}

/** Net house loss if each outcome wins: payout owed on it minus every stake held on the market. */
export function netExposures(outcomes: string[], liabilities: Record<string, OutcomeExposure>): number[] {
  const totalStaked = Object.values(liabilities).reduce((acc, l) => acc + l.staked, 0);
  return outcomes.map((o) => (liabilities[o]?.payout ?? 0) - totalStaked);
}

export function quote(
  outcomes: string[],
  probs: Record<string, number>,
  liabilities: Record<string, OutcomeExposure>,
  margin: number
): Record<string, { decimalOdds: number; probability: number }> {
  const p = outcomes.map((o) => probs[o] ?? 1 / outcomes.length);
  const sum = p.reduce((a, b) => a + b, 0) || 1;
  const odds = priceOutcomes(p, netExposures(outcomes, liabilities), {
    margin,
    liabilityScale: config.BETTING_LIABILITY_SCALE,
    maxSkew: config.BETTING_MAX_SKEW,
  });
  return Object.fromEntries(
    outcomes.map((o, i) => [o, { decimalOdds: odds[i], probability: Math.round((p[i] / sum) * 1e4) / 1e4 }])
  );
}
