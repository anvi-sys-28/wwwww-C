import { createHmac, randomBytes } from 'crypto';

/**
 * Randomness for live round outcomes. It is keyed by a server secret so nobody can work out a round's result
 * from its roundId in advance, and it is deterministic per (game, round, salt) so the live view, admin view
 * and settlement all draw the same outcome.
 *
 * Key: CASINO_OUTCOME_SECRET, else derived from AUTH_SECRET, else a random key for this process (dev only;
 * live bets are in memory too, so a restart loses the round either way).
 */
const outcomeKey: Buffer = ((globalThis as any).__casinoOutcomeKey ??= (() => {
  if (process.env.CASINO_OUTCOME_SECRET) return Buffer.from(process.env.CASINO_OUTCOME_SECRET);
  if (process.env.AUTH_SECRET) return createHmac('sha256', process.env.AUTH_SECRET).update('casino-round-outcome').digest();
  if (process.env.NODE_ENV === 'production') throw new Error('CASINO_OUTCOME_SECRET or AUTH_SECRET must be configured');
  return randomBytes(32);
})());

/** A uniform draw in [0, 1) for each salt, fixed for this game and round. */
export function roundRandom(game: 'ROULETTE' | 'ANDAR_BAHAR', roundId: number): (salt: number) => number {
  return (salt: number) => {
    const digest = createHmac('sha256', outcomeKey).update(`${game}:${roundId}:${salt}`).digest();
    return digest.readUIntBE(0, 6) / 2 ** 48;
  };
}
