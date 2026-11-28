import { z } from 'zod';
import { config } from '../config.js';
import { prisma } from '../db.js';
import { bettingEngine } from './bettingEngine.js';
import { BetError } from './errors.js';
import { recordBetLiability } from './oddsEngine.js';

// No userId here: the bettor comes from the verified session, never from the request.
export const PlaceBetSchema = z.object({
  marketId: z.string().trim().min(1).max(64),
  outcome: z.string().trim().min(1).max(32),
  stake: z.coerce.number().int('Stake must be a whole number of coins').positive(),
  expectedOdds: z.coerce.number().min(1.01),
  // NONE: exact price only. HIGHER: also accept a better price. ANY: accept whatever is on offer.
  acceptOddsChange: z.enum(['NONE', 'HIGHER', 'ANY']).default('HIGHER'),
  idempotencyKey: z.string().trim().min(8).max(64).optional(),
});
export type PlaceBetInput = z.infer<typeof PlaceBetSchema>;

export const ListBetsSchema = z.object({
  matchId: z.string().trim().min(1).optional(),
  status: z.enum(['PENDING', 'WON', 'LOST', 'VOID', 'SETTLED']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  cursor: z.string().optional(),
});

const betInclude = {
  market: {
    select: {
      name: true,
      marketType: true,
      targetValue: true,
      status: true,
      winningOutcome: true,
      match: { select: { id: true, title: true } },
    },
  },
} as const;

type BetWithMarket = Awaited<ReturnType<typeof findBet>>;
function findBet(id: string) {
  return prisma.cricketBet.findUniqueOrThrow({ where: { id }, include: betInclude });
}

export function toPublicBet(b: NonNullable<BetWithMarket>) {
  return {
    id: b.id,
    matchId: b.matchId,
    matchTitle: b.market.match.title,
    marketId: b.marketId,
    marketName: b.market.name,
    marketType: b.market.marketType,
    outcome: b.outcome,
    outcomeLabel: b.outcomeLabel,
    stake: b.stake,
    decimalOdds: b.decimalOdds,
    potentialPayout: b.potentialPayout,
    actualPayout: b.actualPayout,
    status: b.status,
    inPlay: b.inPlay,
    winningOutcome: b.market.winningOutcome,
    createdAt: b.createdAt.toISOString(),
    settledAt: b.settledAt?.toISOString() ?? null,
  };
}
export type PublicBet = ReturnType<typeof toPublicBet>;

function priceAcceptable(offered: number, expected: number, mode: PlaceBetInput['acceptOddsChange']): boolean {
  if (Math.abs(offered - expected) < 1e-9) return true;
  if (mode === 'ANY') return true;
  return mode === 'HIGHER' && offered > expected;
}

/** Places a bet for CasinoUser `casinoUserId` (the session user's internal id). */
export async function placeBet(
  casinoUserId: string,
  input: PlaceBetInput
): Promise<{ bet: PublicBet; newBalance: number; duplicate: boolean }> {
  if (input.stake < config.BETTING_MIN_STAKE) {
    throw new BetError('STAKE_TOO_LOW', `Minimum stake is ${config.BETTING_MIN_STAKE} coins`);
  }
  if (input.stake > config.BETTING_MAX_STAKE) {
    throw new BetError('STAKE_TOO_HIGH', `Maximum stake is ${config.BETTING_MAX_STAKE} coins`);
  }

  const user = await prisma.casinoUser.findUnique({ where: { id: casinoUserId } });
  if (!user) throw new BetError('USER_NOT_FOUND', 'User not found', 404);
  if (user.status !== 'ACTIVE') throw new BetError('USER_SUSPENDED', 'This account has been suspended by Admin', 403);

  if (input.idempotencyKey) {
    const existing = await prisma.cricketBet.findUnique({
      where: { casinoUserId_idempotencyKey: { casinoUserId: user.id, idempotencyKey: input.idempotencyKey } },
      include: betInclude,
    });
    if (existing) return { bet: toPublicBet(existing), newBalance: user.coins, duplicate: true };
  }

  const market = await prisma.cricketMarket.findUnique({ where: { id: input.marketId }, select: { matchId: true } });
  if (!market) throw new BetError('MARKET_NOT_FOUND', 'Market not found', 404);

  // Feed health is evaluated against wall-clock time here, not just the last housekeeping tick.
  const feed = await bettingEngine.getFeedStatus(market.matchId);

  let created;
  try {
    created = await prisma.$transaction(
      async (tx) => {
        // Same lock settlement takes: no bet can land on a market mid-settlement.
        await tx.$queryRaw`SELECT id FROM "CricketMarket" WHERE id = ${input.marketId} FOR UPDATE`;
        const m = await tx.cricketMarket.findUniqueOrThrow({ where: { id: input.marketId }, include: { odds: true } });

        if (m.status === 'SETTLED' || m.status === 'VOID') throw new BetError('MARKET_CLOSED', 'This market is closed', 409);
        if (m.status !== 'ACTIVE') {
          throw new BetError('MARKET_SUSPENDED', 'Market is suspended', 409, { reason: m.suspendReason });
        }
        if (m.inPlay) {
          if (!feed || feed.stale) throw new BetError('MARKET_SUSPENDED', 'Live data is delayed; market suspended', 409, { reason: 'FEED_STALE' });
          if (Date.now() < feed.cooldownUntil) {
            throw new BetError('MARKET_SUSPENDED', 'Market suspended after a key event', 409, { reason: 'EVENT_COOLDOWN' });
          }
        }

        const sel = m.odds.find((o) => o.outcome === input.outcome);
        if (!sel) throw new BetError('VALIDATION', `Unknown outcome "${input.outcome}" for this market`);
        if (sel.suspended) throw new BetError('MARKET_SUSPENDED', 'Selection is suspended', 409, { reason: m.suspendReason });
        if (!priceAcceptable(sel.decimalOdds, input.expectedOdds, input.acceptOddsChange)) {
          throw new BetError('ODDS_CHANGED', `Odds changed from ${input.expectedOdds} to ${sel.decimalOdds}`, 409, {
            oddsId: sel.id,
            currentOdds: sel.decimalOdds,
          });
        }

        const odds = sel.decimalOdds;
        const payout = Math.floor(input.stake * odds);
        if (payout > config.BETTING_MAX_PAYOUT) {
          throw new BetError('MAX_PAYOUT_EXCEEDED', `Maximum payout per bet is ${config.BETTING_MAX_PAYOUT} coins`, 400, {
            maxStake: Math.floor(config.BETTING_MAX_PAYOUT / odds),
          });
        }

        // House exposure if this outcome wins, after this bet.
        const totalStaked = m.odds.reduce((acc, o) => acc + o.totalStaked, 0) + input.stake;
        const exposure = sel.liability + payout - totalStaked;
        if (exposure > config.BETTING_MAX_MARKET_LIABILITY) {
          throw new BetError('LIABILITY_LIMIT', 'This selection has reached its betting limit', 409);
        }

        // Atomic conditional debit: concurrent bets can never overdraw the balance.
        const debit = await tx.casinoUser.updateMany({
          where: { id: user.id, status: 'ACTIVE', coins: { gte: input.stake } },
          data: { coins: { decrement: input.stake } },
        });
        if (debit.count !== 1) {
          const current = await tx.casinoUser.findUnique({ where: { id: user.id }, select: { coins: true } });
          throw new BetError('INSUFFICIENT_COINS', `Insufficient coins. You have ${current?.coins ?? 0}, stake is ${input.stake}`, 400, {
            currentCoins: current?.coins ?? 0,
          });
        }
        const { coins: balanceAfter } = await tx.casinoUser.findUniqueOrThrow({ where: { id: user.id }, select: { coins: true } });

        const bet = await tx.cricketBet.create({
          data: {
            casinoUserId: user.id,
            matchId: m.matchId,
            marketId: m.id,
            oddsId: sel.id,
            outcome: sel.outcome,
            outcomeLabel: sel.label,
            stake: input.stake,
            decimalOdds: odds,
            potentialPayout: payout,
            inPlay: m.inPlay,
            idempotencyKey: input.idempotencyKey,
            balanceAfter,
          },
        });

        await tx.coinTransaction.create({
          data: {
            casinoUserId: user.id,
            amount: -input.stake,
            balanceAfter,
            type: 'CRICKET_BET_PLACED',
            note: `${m.name}: ${sel.label} @ ${odds} (stake ${input.stake})`,
          },
        });

        await tx.cricketOdds.update({
          where: { id: sel.id },
          data: { totalStaked: { increment: input.stake }, liability: { increment: payout }, betCount: { increment: 1 } },
        });

        return { betId: bet.id, balanceAfter, matchId: m.matchId, outcome: sel.outcome, payout };
      },
      { timeout: 15_000, maxWait: 5_000 }
    );
  } catch (err: any) {
    // Two identical requests raced past the idempotency pre-check.
    if (err?.code === 'P2002' && input.idempotencyKey) {
      const existing = await prisma.cricketBet.findUniqueOrThrow({
        where: { casinoUserId_idempotencyKey: { casinoUserId: user.id, idempotencyKey: input.idempotencyKey } },
        include: betInclude,
      });
      return { bet: toPublicBet(existing), newBalance: existing.balanceAfter, duplicate: true };
    }
    throw err;
  }

  await recordBetLiability(input.marketId, created.outcome, input.stake, created.payout);
  bettingEngine.requestReprice(created.matchId);

  return { bet: toPublicBet(await findBet(created.betId)), newBalance: created.balanceAfter, duplicate: false };
}

export async function listBets(casinoUserId: string, query: z.infer<typeof ListBetsSchema>) {
  const user = await prisma.casinoUser.findUnique({ where: { id: casinoUserId }, select: { id: true, coins: true } });
  if (!user) throw new BetError('USER_NOT_FOUND', 'User not found', 404);

  const status =
    query.status === 'SETTLED' ? { in: ['WON', 'LOST', 'VOID'] } : query.status ? { equals: query.status } : undefined;

  const rows = await prisma.cricketBet.findMany({
    where: { casinoUserId: user.id, matchId: query.matchId, status },
    include: betInclude,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: query.limit + 1,
    ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
  });

  const hasMore = rows.length > query.limit;
  const page = rows.slice(0, query.limit);
  const pending = await prisma.cricketBet.aggregate({
    where: { casinoUserId: user.id, status: 'PENDING' },
    _sum: { stake: true, potentialPayout: true },
    _count: true,
  });

  return {
    bets: page.map(toPublicBet),
    nextCursor: hasMore ? page[page.length - 1].id : null,
    balance: user.coins,
    openBets: {
      count: pending._count,
      totalStake: pending._sum.stake ?? 0,
      potentialPayout: pending._sum.potentialPayout ?? 0,
    },
  };
}
