import fs from 'fs';
import path from 'path';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { hashPassword, isBcryptHash } from '@/lib/auth/session';
import { LIVE_TIMING, RoomPlayerBet, getLiveRoundState } from '@/lib/roulette/liveRouletteSync';
import { PAYOUT_RATIO_BY_COVERAGE } from '@/lib/roulette/rouletteEngine';
import { LIVE_AB_TIMING, RoomAndarBaharBet, getLiveAndarBaharState } from '@/lib/andar-bahar/liveAndarBaharSync';
import { roundRandom } from '@/lib/casino/roundRandom';
import { DEFAULT_CONFIG as AB_CONFIG } from '@/lib/andar-bahar/andarBaharEngine';

/**
 * Casino coin ledger, backed by Postgres (CasinoUser / CasinoBet / CoinTransaction).
 *
 * This is the same database the Fastify backend uses, so casino games and
 * cricket betting share one balance. Coins only ever move inside a DB
 * transaction with the user's row locked. Multiplayer round state (who is
 * online, live table bets) stays in memory: it is ephemeral by design.
 */

// Never carries the password hash: these records are returned by admin APIs.
export interface CasinoUserRecord {
  id: string;
  userId: string;
  role: 'ADMIN' | 'USER';
  coins: number;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
}

export interface CasinoBetRecord {
  id: string;
  userId: string;
  playerName: string;
  game: 'ROULETTE' | 'ANDAR_BAHAR';
  roundId: number;
  betAmount: number;
  payout: number;
  won: boolean;
  balanceAfter: number;
  details: any;
  createdAt: string;
}

export interface CoinTransactionRecord {
  id: string;
  userId: string;
  amount: number;
  balanceAfter: number;
  type: string;
  note?: string;
  createdAt: string;
}

export interface ActiveSessionRecord {
  userId: string;
  playerName: string;
  game: 'ROULETTE' | 'ANDAR_BAHAR' | 'LOUNGE';
  lastSeen: number;
}

export interface LiveRouletteBet {
  userId: string;
  playerName: string;
  numbers: number[];
  amount: number;
  label: string;
  placedAt: number;
}

export interface LiveAndarBaharBet {
  userId: string;
  playerName: string;
  side: 'ANDAR' | 'BAHAR';
  amount: number;
  placedAt: number;
}

export interface SettlementResult {
  newBalance: number;
  betRecord: CasinoBetRecord;
  wager: number;
  payout: number;
  won: boolean;
  /** True when this round had already been settled and nothing changed. */
  alreadySettled: boolean;
}

/** A settle request the server refuses. `status` is the HTTP status the route should answer with. */
export class SettlementError extends Error {
  constructor(public code: 'INVALID_ROUND' | 'ROUND_NOT_SETTLED' | 'NO_BETS' | 'BETS_UNAVAILABLE' | 'LEDGER_MISMATCH', message: string, public status = 409) {
    super(message);
  }
}

type Game = 'ROULETTE' | 'ANDAR_BAHAR';
type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

// Live bets are kept for this many rounds (1 hour of 20s rounds). After that a round can no longer be settled.
const LIVE_ROUND_RETENTION = 180;

// In-memory multiplayer state (ephemeral by design). It lives on globalThis so the live, settle and
// admin route modules share one copy, including across dev hot reloads.
const liveState = ((globalThis as any).__casinoLiveState ??= {
  activeSessions: new Map<string, ActiveSessionRecord>(),
  rouletteBets: new Map<number, LiveRouletteBet[]>(),
  andarBaharBets: new Map<number, LiveAndarBaharBet[]>(),
}) as {
  activeSessions: Map<string, ActiveSessionRecord>;
  rouletteBets: Map<number, LiveRouletteBet[]>;
  andarBaharBets: Map<number, LiveAndarBaharBet[]>;
};
const activeSessions = liveState.activeSessions;
const liveRouletteBets = liveState.rouletteBets;
const liveAndarBaharBets = liveState.andarBaharBets;

function pruneRounds(bets: Map<number, unknown>, roundId: number) {
  for (const id of bets.keys()) {
    if (id < roundId - LIVE_ROUND_RETENTION) bets.delete(id);
  }
}

/** First moment of a round's settle phase: betting is closed and the outcome is final. */
function settlePhaseStartMs(game: Game, roundId: number): number {
  return game === 'ROULETTE'
    ? roundId * LIVE_TIMING.TOTAL_CYCLE_MS + LIVE_TIMING.BETTING_MS + LIVE_TIMING.SPINNING_MS
    : roundId * LIVE_AB_TIMING.TOTAL_CYCLE_MS + LIVE_AB_TIMING.BETTING_MS + LIVE_AB_TIMING.DEALING_MS;
}

function toRouletteRoomBets(bets: LiveRouletteBet[]): RoomPlayerBet[] {
  return bets.map((b) => ({
    playerId: b.userId,
    playerName: b.playerName,
    avatarColor: '#D4AF37',
    numbers: b.numbers,
    amount: b.amount,
    label: b.label,
  }));
}

function toAndarBaharRoomBets(bets: LiveAndarBaharBet[]): RoomAndarBaharBet[] {
  return bets.map((b) => ({
    playerId: b.userId,
    playerName: b.playerName,
    avatarColor: '#D4AF37',
    side: b.side,
    amount: b.amount,
  }));
}

/**
 * Outcome and this user's winnings for a settled round, from the bets the server registered.
 * The outcome uses every player's bets, exactly as the live state does.
 */
function evaluateRound(game: Game, roundId: number, userId: string) {
  const lastMs = (roundId + 1) * (game === 'ROULETTE' ? LIVE_TIMING : LIVE_AB_TIMING).TOTAL_CYCLE_MS - 1;
  if (game === 'ROULETTE') {
    const all = liveRouletteBets.get(roundId) || [];
    const mine = all.filter((b) => b.userId === userId);
    const { winningNumber } = getLiveRoundState(lastMs, [], toRouletteRoomBets(all), roundRandom('ROULETTE', roundId));
    const winningBets = mine
      .filter((b) => b.numbers.includes(winningNumber))
      .map((b) => {
        const profit = Math.round(b.amount * (PAYOUT_RATIO_BY_COVERAGE[b.numbers.length] ?? 0));
        return { label: b.label, numbers: b.numbers, amount: b.amount, payout: b.amount + profit };
      });
    return {
      wager: mine.reduce((s, b) => s + b.amount, 0),
      payout: winningBets.reduce((s, b) => s + b.payout, 0),
      betCount: mine.length,
      details: {
        winningNumber,
        bets: mine.map((b) => ({ label: b.label, numbers: b.numbers, amount: b.amount })),
        winningBets,
      },
    };
  }
  const all = liveAndarBaharBets.get(roundId) || [];
  const mine = all.filter((b) => b.userId === userId);
  const state = getLiveAndarBaharState(lastMs, undefined, toAndarBaharRoomBets(all), roundRandom('ANDAR_BAHAR', roundId));
  const winningBets = mine
    .filter((b) => b.side === state.winningSide)
    .map((b) => ({ side: b.side, amount: b.amount, payout: Math.round(b.amount * AB_CONFIG.payoutMultiplier) }));
  return {
    wager: mine.reduce((s, b) => s + b.amount, 0),
    payout: winningBets.reduce((s, b) => s + b.payout, 0),
    betCount: mine.length,
    details: {
      winningSide: state.winningSide,
      betSide: mine[0]?.side ?? null,
      bets: mine.map((b) => ({ side: b.side, amount: b.amount })),
      winningBets,
      openingCard: state.openingCard,
      matchingCard: state.matchingCard,
      totalCardsDealt: state.dealtSteps.length,
    },
  };
}

type DbUser = Awaited<ReturnType<typeof prisma.casinoUser.findFirst>>;

function toUserRecord(u: NonNullable<DbUser>): CasinoUserRecord {
  return {
    id: u.id,
    userId: u.userId,
    role: u.role === 'ADMIN' ? 'ADMIN' : 'USER',
    coins: u.coins,
    status: u.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE',
    createdAt: u.createdAt.toISOString(),
  };
}

function roundNote(game: Game, roundId: number): string {
  return `Bet on ${game} Round #${roundId}`;
}

/** Serialises every balance change for one user for the rest of the transaction. */
async function lockUser(tx: Tx, id: string): Promise<number> {
  const rows = await tx.$queryRaw<Array<{ coins: number }>>`SELECT coins FROM "CasinoUser" WHERE id = ${id} FOR UPDATE`;
  return rows[0]?.coins ?? 0;
}

// ---------------------------------------------------------------------------
// One-time import of the legacy JSON ledger (data/casino_data.json), if present.
// Users that already exist in Postgres are left untouched.
// ---------------------------------------------------------------------------
let legacyImport: Promise<void> | null = null;

function legacyFile(): string | null {
  const cwd = process.cwd();
  for (const p of [path.resolve(cwd, '..', 'data', 'casino_data.json'), path.resolve(cwd, 'data', 'casino_data.json')]) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

async function importLegacyJson(): Promise<void> {
  const file = legacyFile();
  if (!file) return;
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf-8'));
    const users: Array<CasinoUserRecord & { password?: string }> = Object.values(parsed.users ?? {});
    let imported = 0;
    for (const u of users) {
      if (!u?.userId) continue;
      const exists = await prisma.casinoUser.findFirst({ where: { userId: { equals: u.userId, mode: 'insensitive' } } });
      if (exists) continue;
      await prisma.casinoUser.create({
        data: {
          userId: u.userId,
          password: u.password && isBcryptHash(u.password) ? u.password : await hashPassword(u.password || 'pass123'),
          role: u.role === 'ADMIN' ? 'ADMIN' : 'USER',
          coins: Math.max(0, Math.floor(Number(u.coins) || 0)),
          status: u.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE',
          coinTransactions: {
            create: {
              amount: Math.max(0, Math.floor(Number(u.coins) || 0)),
              balanceAfter: Math.max(0, Math.floor(Number(u.coins) || 0)),
              type: 'ADMIN_ALLOT',
              note: 'Imported from legacy casino_data.json',
            },
          },
        },
      });
      imported++;
    }
    fs.renameSync(file, `${file}.imported-${Date.now()}`);
    console.log(`[casinoStore] Imported ${imported} users from legacy ${file}`);
  } catch (e) {
    console.error('[casinoStore] Legacy JSON import failed (will retry on next start):', e);
  }
}

function ensureImported(): Promise<void> {
  if (!legacyImport) legacyImport = importLegacyJson();
  return legacyImport;
}

export const casinoStore = {
  // Session & Online Presence Tracking
  touchSession(userId: string, playerName: string, game: 'ROULETTE' | 'ANDAR_BAHAR' | 'LOUNGE') {
    const cleanId = String(userId).trim();
    if (!cleanId) return;
    activeSessions.set(cleanId, { userId: cleanId, playerName: playerName || cleanId, game, lastSeen: Date.now() });
  },

  getOnlineCount(game: Game): { count: number; players: string[] } {
    const now = Date.now();
    const active: string[] = [];
    for (const [uid, sess] of activeSessions.entries()) {
      if (sess.game === game && now - sess.lastSeen < 15000) {
        active.push(sess.playerName || uid);
      }
    }
    return { count: Math.max(1, active.length), players: active.length > 0 ? active : ['You'] };
  },

  // User Management
  async getUser(userId: string): Promise<CasinoUserRecord | null> {
    await ensureImported();
    const clean = String(userId).trim();
    if (!clean) return null;
    const u = await prisma.casinoUser.findFirst({ where: { userId: { equals: clean, mode: 'insensitive' } } });
    return u ? toUserRecord(u) : null;
  },

  async getAllUsers(): Promise<CasinoUserRecord[]> {
    await ensureImported();
    const users = await prisma.casinoUser.findMany({ orderBy: { createdAt: 'desc' } });
    return users.map(toUserRecord);
  },

  async createUser(
    userId: string,
    password: string,
    initialCoins: number = 0,
    role: 'ADMIN' | 'USER' = 'USER'
  ): Promise<CasinoUserRecord> {
    const clean = String(userId).trim();
    if (await this.getUser(clean)) {
      throw new Error(`User with ID "${clean}" already exists.`);
    }
    const coins = Math.max(0, Math.floor(Number(initialCoins) || 0));
    try {
      const u = await prisma.casinoUser.create({
        data: {
          userId: clean,
          password: await hashPassword(String(password).trim()),
          role,
          coins,
          status: 'ACTIVE',
          ...(coins > 0
            ? {
                coinTransactions: {
                  create: { amount: coins, balanceAfter: coins, type: 'ADMIN_ALLOT', note: 'Initial account allotment by Admin' },
                },
              }
            : {}),
        },
      });
      return toUserRecord(u);
    } catch (e: any) {
      if (e?.code === 'P2002') throw new Error(`User with ID "${clean}" already exists.`);
      throw e;
    }
  },

  async allotCoins(userId: string, amount: number, note: string = 'Admin allotment'): Promise<number> {
    const user = await this.getUser(userId);
    if (!user) throw new Error(`User "${String(userId).trim()}" not found.`);
    const allot = Math.max(0, Math.floor(Number(amount) || 0));

    return prisma.$transaction(async (tx) => {
      const updated = await tx.casinoUser.update({ where: { id: user.id }, data: { coins: { increment: allot } } });
      await tx.coinTransaction.create({
        data: { casinoUserId: user.id, amount: allot, balanceAfter: updated.coins, type: 'ADMIN_ALLOT', note },
      });
      return updated.coins;
    });
  },

  // Deduct Coins on Bet Placement. `userId` must come from a verified session.
  async deductCoinsForBet(userId: string, amount: number, game: Game, roundId: number): Promise<number> {
    const user = await this.getUser(userId);
    if (!user) throw new Error(`User "${String(userId).trim()}" not found.`);

    const wager = Math.floor(Number(amount));
    if (wager <= 0) return user.coins;

    return prisma.$transaction(async (tx) => {
      // Conditional decrement: concurrent bets can never take the balance below zero.
      const debit = await tx.casinoUser.updateMany({
        where: { id: user.id, coins: { gte: wager } },
        data: { coins: { decrement: wager } },
      });
      if (debit.count !== 1) {
        const current = await tx.casinoUser.findUnique({ where: { id: user.id }, select: { coins: true } });
        throw new Error(`INSUFFICIENT_COINS: Balance is ${current?.coins ?? 0}, bet requires ${wager}`);
      }
      const { coins } = await tx.casinoUser.findUniqueOrThrow({ where: { id: user.id }, select: { coins: true } });
      // The note doubles as the durable record that this round's wager was already taken (see settleRound).
      await tx.coinTransaction.create({
        data: { casinoUserId: user.id, amount: -wager, balanceAfter: coins, type: 'BET_SPENT', note: roundNote(game, roundId) },
      });
      return coins;
    });
  },

  // Gives back a bet whose coins were taken but which was never registered (it arrived after betting closed).
  async refundBet(userId: string, amount: number, game: Game, roundId: number): Promise<number> {
    const user = await this.getUser(userId);
    if (!user) throw new Error(`User "${String(userId).trim()}" not found.`);
    const refund = Math.floor(Number(amount));
    if (refund <= 0) return user.coins;

    return prisma.$transaction(async (tx) => {
      const { coins } = await tx.casinoUser.update({ where: { id: user.id }, data: { coins: { increment: refund } } });
      // Same note as the BET_SPENT row, so settlement nets the two out.
      await tx.coinTransaction.create({
        data: { casinoUserId: user.id, amount: refund, balanceAfter: coins, type: 'BET_REFUND', note: roundNote(game, roundId) },
      });
      return coins;
    });
  },

  /**
   * Idempotent, server-authoritative round settlement. `userId` must come from a verified session.
   * The outcome and payout come only from the bets this server registered for the round; nothing
   * the client says about the result is trusted. Refused before the round's settle phase and for
   * rounds the user did not bet on.
   */
  async settleRound(params: { userId: string; game: Game; roundId: number }): Promise<SettlementResult> {
    const { userId, game, roundId } = params;
    if (!Number.isSafeInteger(roundId) || roundId <= 0) {
      throw new SettlementError('INVALID_ROUND', 'roundId must be a positive integer.', 400);
    }
    if (Date.now() < settlePhaseStartMs(game, roundId)) {
      throw new SettlementError('ROUND_NOT_SETTLED', `Round #${roundId} has not reached its settle phase yet.`);
    }

    const user = await this.getUser(userId);
    if (!user) throw new Error(`User "${String(userId).trim()}" not found.`);

    return prisma.$transaction(async (tx) => {
      let coins = await lockUser(tx, user.id);

      // Prevent duplicate settlement if client retries or multiple events fire
      const existing = await tx.casinoBet.findFirst({ where: { casinoUserId: user.id, game, roundId } });
      if (existing) {
        return {
          newBalance: coins,
          betRecord: toBetRecord(existing, user.userId),
          wager: existing.betAmount,
          payout: existing.payout,
          won: existing.won,
          alreadySettled: true,
        };
      }

      // Coins taken for this round's bets, net of refunds for bets that arrived too late.
      const paid = await tx.coinTransaction.aggregate({
        where: { casinoUserId: user.id, type: { in: ['BET_SPENT', 'BET_REFUND'] }, note: roundNote(game, roundId) },
        _sum: { amount: true },
      });
      const deducted = -(paid._sum.amount ?? 0);

      const round = evaluateRound(game, roundId, user.userId);
      if (round.betCount === 0) {
        if (deducted > 0) {
          throw new SettlementError(
            'BETS_UNAVAILABLE',
            `The bets for round #${roundId} are no longer held by the server, so it cannot be settled.`
          );
        }
        throw new SettlementError('NO_BETS', `No bets were placed on round #${roundId}.`);
      }
      if (round.wager > deducted) {
        // Every registered bet is paid for before it is registered, so this means the ledger and the table disagree.
        console.error(`[casinoStore] ${game} round #${roundId} for ${user.userId}: registered ${round.wager}, paid ${deducted}`);
        throw new SettlementError('LEDGER_MISMATCH', `Round #${roundId} cannot be settled: the bets do not match the coins taken.`);
      }

      const { wager, payout } = round;
      if (payout > 0) {
        coins = (await tx.casinoUser.update({ where: { id: user.id }, data: { coins: { increment: payout } } })).coins;
        await tx.coinTransaction.create({
          data: {
            casinoUserId: user.id,
            amount: payout,
            balanceAfter: coins,
            type: 'BET_WON',
            note: `Won ${payout} coins on ${game} Round #${roundId}`,
          },
        });
      }

      const bet = await tx.casinoBet.create({
        data: {
          casinoUserId: user.id,
          game,
          roundId,
          playerName: user.userId,
          betAmount: wager,
          payout,
          won: payout > 0,
          balanceAfter: coins,
          details: round.details as Prisma.InputJsonObject,
        },
      });
      return { newBalance: coins, betRecord: toBetRecord(bet, user.userId), wager, payout, won: payout > 0, alreadySettled: false };
    });
  },

  async getUserBets(userId: string, limit = 500): Promise<CasinoBetRecord[]> {
    const user = await this.getUser(userId);
    if (!user) return [];
    const bets = await prisma.casinoBet.findMany({
      where: { casinoUserId: user.id },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return bets.map((b) => toBetRecord(b, user.userId));
  },

  async getUserTransactions(userId: string, limit = 500): Promise<CoinTransactionRecord[]> {
    const user = await this.getUser(userId);
    if (!user) return [];
    const txs = await prisma.coinTransaction.findMany({
      where: { casinoUserId: user.id },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return txs.map((t) => ({
      id: t.id,
      userId: user.userId,
      amount: t.amount,
      balanceAfter: t.balanceAfter,
      type: t.type,
      note: t.note ?? undefined,
      createdAt: t.createdAt.toISOString(),
    }));
  },

  async getRecentWinners(game?: Game, limit: number = 30): Promise<CasinoBetRecord[]> {
    const bets = await prisma.casinoBet.findMany({
      where: { won: true, payout: { gt: 0 }, ...(game ? { game } : { game: { in: ['ROULETTE', 'ANDAR_BAHAR'] } }) },
      include: { casinoUser: { select: { userId: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return bets.map((b) => toBetRecord(b, b.casinoUser.userId));
  },

  // Live Multiplayer Bets Cache. Settlement reads these, so only register a bet once its coins are taken.
  registerRouletteBet(roundId: number, bet: LiveRouletteBet) {
    if (!liveRouletteBets.has(roundId)) {
      liveRouletteBets.set(roundId, []);
      pruneRounds(liveRouletteBets, roundId);
    }
    liveRouletteBets.get(roundId)!.push(bet);
  },

  getRouletteBetsForRound(roundId: number): LiveRouletteBet[] {
    return liveRouletteBets.get(roundId) || [];
  },

  getRouletteRoomBets(roundId: number): RoomPlayerBet[] {
    return toRouletteRoomBets(this.getRouletteBetsForRound(roundId));
  },

  registerAndarBaharBet(roundId: number, bet: LiveAndarBaharBet) {
    if (!liveAndarBaharBets.has(roundId)) {
      liveAndarBaharBets.set(roundId, []);
      pruneRounds(liveAndarBaharBets, roundId);
    }
    liveAndarBaharBets.get(roundId)!.push(bet);
  },

  getAndarBaharBetsForRound(roundId: number): LiveAndarBaharBet[] {
    return liveAndarBaharBets.get(roundId) || [];
  },

  getAndarBaharRoomBets(roundId: number): RoomAndarBaharBet[] {
    return toAndarBaharRoomBets(this.getAndarBaharBetsForRound(roundId));
  },

  // Analytics & Stats for Admin
  async getGameStats(game: Game) {
    const [agg, wins, recent] = await Promise.all([
      prisma.casinoBet.aggregate({ where: { game }, _count: true, _sum: { betAmount: true, payout: true } }),
      prisma.casinoBet.count({ where: { game, won: true } }),
      prisma.casinoBet.findMany({
        where: { game },
        include: { casinoUser: { select: { userId: true } } },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);
    const totalGames = agg._count;
    const totalWagered = agg._sum.betAmount ?? 0;
    const totalPayout = agg._sum.payout ?? 0;

    return {
      totalGames,
      wins,
      losses: totalGames - wins,
      winRate: totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0,
      totalWagered,
      totalPayout,
      houseProfit: totalWagered - totalPayout,
      recentBets: recent.map((b) => toBetRecord(b, b.casinoUser.userId)),
    };
  },
};

function toBetRecord(
  b: { id: string; game: string; roundId: number | null; playerName: string | null; betAmount: number; payout: number; won: boolean; balanceAfter: number; details: unknown; createdAt: Date },
  userId: string
): CasinoBetRecord {
  return {
    id: b.id,
    userId,
    playerName: b.playerName || userId,
    game: b.game === 'ANDAR_BAHAR' ? 'ANDAR_BAHAR' : 'ROULETTE',
    roundId: b.roundId ?? 0,
    betAmount: b.betAmount,
    payout: b.payout,
    won: b.won,
    balanceAfter: b.balanceAfter,
    details: b.details ?? {},
    createdAt: b.createdAt.toISOString(),
  };
}
