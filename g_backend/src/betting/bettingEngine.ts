import { config } from '../config.js';
import { prisma } from '../db.js';
import { redis, RedisKeys } from '../redis.js';
import { publish } from '../realtime/pubsub.js';
import { getTeamComparison } from '../stats/index.js';
import type { Match, MatchState } from '../types/models.js';
import { evaluateMarket, marketSpecs, type EvalContext } from './markets.js';
import { predictChaseWinProbability } from './mlPredictor.js';
import { getLiabilities, marginFor, quote } from './oddsEngine.js';
import { log5 } from './pricing.js';
import { settleMarket } from './settlement.js';
import { snapshotFromMatch, snapshotFromMatchState } from './snapshot.js';
import type { BettingSnapshot, FeedStatus, MarketType, OddsBoard, PublicMarket } from './types.js';

const HOUSEKEEPING_MS = 5_000;
const UPCOMING_EVERY_N_TICKS = 12; // re-evaluate upcoming matches once a minute
const PRIOR_TTL_MS = 6 * 3600 * 1000;
const BOARD_TTL_SECONDS = 6 * 3600;
const SETTLED_OVER_MARKETS_ON_BOARD = 3;

interface TrackedMatch {
  snapshot: BettingSnapshot;
  cooldownUntil: number;
}

type MarketWithOdds = Awaited<ReturnType<typeof loadOpenMarkets>>[number];

function loadOpenMarkets(matchId: string) {
  return prisma.cricketMarket.findMany({
    where: { matchId, status: { in: ['ACTIVE', 'SUSPENDED'] } },
    include: { odds: { orderBy: { outcome: 'asc' } } },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
}

function totalBalls(s: BettingSnapshot): number {
  return s.innings.reduce((acc, i) => acc + i.balls, 0);
}

/** Wickets, a new innings, or a status change: prices are unreliable for a moment. */
function isMaterialEvent(prev: BettingSnapshot, next: BettingSnapshot): boolean {
  if (prev.status !== next.status) return true;
  if (next.innings.length !== prev.innings.length) return true;
  return next.innings.some((inn, i) => inn.wickets > (prev.innings[i]?.wickets ?? 0));
}

/** Providers occasionally serve an older snapshot (cache, mock replay). Never let it reopen markets. */
function isRegression(prev: BettingSnapshot, next: BettingSnapshot): boolean {
  if ((prev.status === 'completed' || prev.status === 'abandoned') && next.status !== prev.status) return true;
  if (next.innings.length < prev.innings.length) return true;
  return next.innings.length === prev.innings.length && totalBalls(next) < totalBalls(prev);
}

export class BettingEngine {
  private tracked = new Map<string, TrackedMatch>();
  private locks = new Map<string, Promise<unknown>>();
  private repriceTimers = new Map<string, NodeJS.Timeout>();
  private priors = new Map<string, { value: number | null; expiresAt: number }>();
  private lastBoards = new Map<string, OddsBoard>();
  private fkWarned = new Set<string>();
  private timer: NodeJS.Timeout | null = null;
  private tick = 0;

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.housekeeping().catch((e) => console.warn('[BettingEngine] housekeeping:', e.message)), HOUSEKEEPING_MS);
    console.log('🎯 [BettingEngine] Started (housekeeping every 5s)');
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    for (const t of this.repriceTimers.values()) clearTimeout(t);
    this.repriceTimers.clear();
  }

  // --- Feed entry points ----------------------------------------------------

  async ingestMatches(matches: Match[], source: string): Promise<void> {
    const fetchedAt = Date.now();
    for (const m of matches) {
      const snapshot = snapshotFromMatch(m, fetchedAt, source);
      if (snapshot) await this.ingest(snapshot);
    }
  }

  async ingestMatchState(state: MatchState, source: string): Promise<void> {
    const snapshot = snapshotFromMatchState(state, Date.now(), source);
    if (snapshot) await this.ingest(snapshot);
  }

  async ingest(snapshot: BettingSnapshot): Promise<void> {
    await this.withLock(snapshot.matchId, () => this.process(snapshot, true));
  }

  /** Debounced re-price after a bet changes the liability picture. */
  requestReprice(matchId: string): void {
    if (this.repriceTimers.has(matchId)) return;
    const t = setTimeout(() => {
      this.repriceTimers.delete(matchId);
      const tracked = this.tracked.get(matchId);
      // Untracked (e.g. admin action after the feed moved on): just refresh the published board.
      const job = tracked ? () => this.process(tracked.snapshot, false) : () => this.publishBoard(matchId);
      this.withLock(matchId, job).catch((e) => console.warn(`[BettingEngine] reprice ${matchId}:`, e.message));
    }, 300);
    this.repriceTimers.set(matchId, t);
  }

  // --- Reads used by routes -------------------------------------------------

  async getFeedStatus(matchId: string): Promise<FeedStatus | null> {
    const tracked = this.tracked.get(matchId);
    if (tracked) return this.feedStatus(tracked);
    try {
      const raw = await redis.get(RedisKeys.cricketFeed(matchId));
      if (!raw) return null;
      const feed = JSON.parse(raw) as FeedStatus;
      return { ...feed, stale: feed.status === 'live' && Date.now() - feed.fetchedAt > config.BETTING_MAX_FEED_AGE_MS };
    } catch {
      return null;
    }
  }

  async getBoard(matchId: string): Promise<OddsBoard> {
    const cached = this.lastBoards.get(matchId);
    if (cached) return { ...cached, feed: await this.getFeedStatus(matchId) };
    try {
      const raw = await redis.get(RedisKeys.cricketBoard(matchId));
      if (raw) return { ...(JSON.parse(raw) as OddsBoard), feed: await this.getFeedStatus(matchId) };
    } catch {}
    return this.buildBoard(matchId);
  }

  // --- Core -----------------------------------------------------------------

  private async withLock<T>(matchId: string, fn: () => Promise<T>): Promise<T> {
    const previous = this.locks.get(matchId) ?? Promise.resolve();
    const run = previous.catch(() => {}).then(fn);
    this.locks.set(matchId, run);
    try {
      return await run;
    } finally {
      if (this.locks.get(matchId) === run) this.locks.delete(matchId);
    }
  }

  private feedStatus(t: TrackedMatch): FeedStatus {
    const s = t.snapshot;
    return {
      matchId: s.matchId,
      status: s.status,
      fetchedAt: s.fetchedAt,
      stale: s.status === 'live' && Date.now() - s.fetchedAt > config.BETTING_MAX_FEED_AGE_MS,
      cooldownUntil: t.cooldownUntil,
    };
  }

  private async process(snapshot: BettingSnapshot, isNewData: boolean): Promise<void> {
    const matchId = snapshot.matchId;
    const prev = this.tracked.get(matchId);
    if (prev && isNewData && isRegression(prev.snapshot, snapshot)) {
      console.warn(`[BettingEngine] Ignoring regressed snapshot for ${matchId} (${snapshot.source})`);
      return;
    }

    let cooldownUntil = prev?.cooldownUntil ?? 0;
    if (prev && isNewData && isMaterialEvent(prev.snapshot, snapshot)) {
      cooldownUntil = Date.now() + config.BETTING_EVENT_COOLDOWN_MS;
    }
    const tracked: TrackedMatch = { snapshot, cooldownUntil };
    this.tracked.set(matchId, tracked);
    const feed = this.feedStatus(tracked);
    redis.set(RedisKeys.cricketFeed(matchId), JSON.stringify(feed), 'EX', BOARD_TTL_SECONDS).catch(() => {});

    const now = Date.now();
    if (!(await this.ensureMarkets(snapshot, now))) return;

    const markets = await loadOpenMarkets(matchId);
    if (markets.length > 0) {
      const ctx: EvalContext = {
        now,
        prematchCloseMs: config.BETTING_PREMATCH_CLOSE_MS,
        preMatchProbA: await this.preMatchPrior(snapshot),
        ml: await predictChaseWinProbability(snapshot),
        mlWeight: config.ML_PREDICTOR_WEIGHT,
      };
      for (const market of markets) {
        await this.applyEvaluation(market, snapshot, ctx, feed);
      }
    }

    await this.publishBoard(matchId);
  }

  private async applyEvaluation(market: MarketWithOdds, s: BettingSnapshot, ctx: EvalContext, feed: FeedStatus): Promise<void> {
    const ev = evaluateMarket(market, s, ctx);
    if (ev.action === 'SETTLE') {
      await settleMarket(market.id, { kind: 'SETTLE', winningOutcome: ev.winningOutcome, note: ev.note });
      return;
    }
    if (ev.action === 'VOID') {
      await settleMarket(market.id, { kind: 'VOID', note: ev.note });
      return;
    }

    const inPlay = s.status === 'live';
    let status: 'ACTIVE' | 'SUSPENDED' = ev.action === 'OPEN' ? 'ACTIVE' : 'SUSPENDED';
    let reason: string | null = ev.action === 'SUSPEND' ? ev.reason : null;
    if (market.suspendReason === 'MANUAL') {
      status = 'SUSPENDED';
      reason = 'MANUAL';
    } else if (status === 'ACTIVE' && inPlay && feed.stale) {
      status = 'SUSPENDED';
      reason = 'FEED_STALE';
    } else if (status === 'ACTIVE' && inPlay && ctx.now < feed.cooldownUntil) {
      status = 'SUSPENDED';
      reason = 'EVENT_COOLDOWN';
    }

    const margin = marginFor(market.marketType as MarketType, inPlay);
    const writes = [];
    if (market.status !== status || market.suspendReason !== reason || market.inPlay !== inPlay || market.margin !== margin) {
      writes.push(
        prisma.cricketMarket.update({ where: { id: market.id }, data: { status, suspendReason: reason, inPlay, margin } })
      );
    }

    const probs = ev.probs;
    if (probs) {
      const liabilities = await getLiabilities(market.id, market.odds);
      const quotes = quote(market.odds.map((o) => o.outcome), probs, liabilities, margin);
      for (const o of market.odds) {
        const q = quotes[o.outcome];
        const suspended = status !== 'ACTIVE';
        if (q.decimalOdds !== o.decimalOdds || q.probability !== o.probability || suspended !== o.suspended) {
          writes.push(
            prisma.cricketOdds.update({
              where: { id: o.id },
              data: { decimalOdds: q.decimalOdds, probability: q.probability, suspended },
            })
          );
        }
      }
    } else if (market.odds.some((o) => !o.suspended)) {
      writes.push(prisma.cricketOdds.updateMany({ where: { marketId: market.id }, data: { suspended: true } }));
    }

    if (writes.length > 0) await prisma.$transaction(writes);
  }

  /** Create any market the catalogue says should exist. Returns false if the Match row is missing. */
  private async ensureMarkets(s: BettingSnapshot, now: number): Promise<boolean> {
    const specs = marketSpecs(s, now, config.BETTING_PREMATCH_CLOSE_MS);
    if (specs.length === 0) return true;

    const existing = await prisma.cricketMarket.findMany({ where: { matchId: s.matchId }, select: { marketKey: true } });
    const have = new Set(existing.map((m) => m.marketKey));

    for (const spec of specs.filter((sp) => !have.has(sp.marketKey))) {
      try {
        await prisma.cricketMarket.create({
          data: {
            matchId: s.matchId,
            marketKey: spec.marketKey,
            marketType: spec.marketType,
            name: spec.name,
            description: spec.description,
            inningsNumber: spec.inningsNumber,
            overNumber: spec.overNumber,
            targetValue: spec.targetValue,
            sortOrder: spec.sortOrder + (spec.overNumber ?? 0),
            status: 'SUSPENDED',
            suspendReason: 'DATA_UNAVAILABLE',
            inPlay: s.status === 'live',
            margin: marginFor(spec.marketType, s.status === 'live'),
            // Placeholder prices; the evaluation pass right after this prices them properly.
            odds: {
              create: spec.outcomes.map((o) => ({
                outcome: o.outcome,
                label: o.label,
                decimalOdds: 1.01,
                probability: 1 / spec.outcomes.length,
                suspended: true,
              })),
            },
          },
        });
      } catch (err: any) {
        if (err?.code === 'P2002') continue; // created concurrently
        if (err?.code === 'P2003') {
          if (!this.fkWarned.has(s.matchId)) {
            this.fkWarned.add(s.matchId);
            console.warn(`[BettingEngine] Match ${s.matchId} not persisted yet; markets deferred.`);
          }
          return false;
        }
        throw err;
      }
    }
    return true;
  }

  /** Pre-match P(TEAM_A) from historical win rates (Cricsheet), via log5. Null when there's no history. */
  private async preMatchPrior(s: BettingSnapshot): Promise<number | null> {
    const cached = this.priors.get(s.matchId);
    if (cached && cached.expiresAt > Date.now()) return cached.value;

    let value: number | null = null;
    try {
      const [a, b] = await Promise.all([
        prisma.team.findUnique({ where: { code: s.teamA.code }, select: { id: true } }),
        prisma.team.findUnique({ where: { code: s.teamB.code }, select: { id: true } }),
      ]);
      if (a && b) {
        const cmp = await getTeamComparison(a.id, b.id, { prisma, redis, statsVersion: 1 });
        const wa = cmp.teamA.winPercentage;
        const wb = cmp.teamB.winPercentage;
        if (wa !== null && wb !== null) value = log5(wa / 100, wb / 100);
      }
    } catch {
      value = null;
    }
    this.priors.set(s.matchId, { value, expiresAt: Date.now() + PRIOR_TTL_MS });
    return value;
  }

  private async buildBoard(matchId: string): Promise<OddsBoard> {
    const markets = await prisma.cricketMarket.findMany({
      where: { matchId },
      include: { odds: { orderBy: { outcome: 'asc' } } },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    // Keep the board small: only the most recent few finished over markets.
    const finishedOvers = markets
      .filter((m) => m.marketType === 'OVER_RUNS' && (m.status === 'SETTLED' || m.status === 'VOID'))
      .sort((x, y) => (y.settledAt?.getTime() ?? 0) - (x.settledAt?.getTime() ?? 0))
      .slice(SETTLED_OVER_MARKETS_ON_BOARD)
      .map((m) => m.id);
    const hidden = new Set(finishedOvers);

    const previous = this.lastBoards.get(matchId);
    const prevOdds = new Map<string, { odds: number; previous: number | null }>();
    previous?.markets.forEach((m) => m.selections.forEach((sel) => prevOdds.set(sel.oddsId, { odds: sel.decimalOdds, previous: sel.previousOdds })));

    const publicMarkets: PublicMarket[] = markets
      .filter((m) => !hidden.has(m.id))
      .map((m) => ({
        id: m.id,
        marketKey: m.marketKey,
        marketType: m.marketType as MarketType,
        name: m.name,
        description: m.description,
        status: m.status as PublicMarket['status'],
        suspendReason: m.suspendReason,
        inPlay: m.inPlay,
        targetValue: m.targetValue,
        sortOrder: m.sortOrder,
        winningOutcome: m.winningOutcome,
        selections: m.odds.map((o) => {
          const before = prevOdds.get(o.id);
          const changed = before && before.odds !== o.decimalOdds;
          return {
            oddsId: o.id,
            outcome: o.outcome,
            label: o.label,
            decimalOdds: o.decimalOdds,
            previousOdds: changed ? before.odds : before?.previous ?? null,
            suspended: o.suspended || m.status !== 'ACTIVE',
          };
        }),
      }));

    return { matchId, generatedAt: Date.now(), feed: await this.getFeedStatus(matchId), markets: publicMarkets };
  }

  private async publishBoard(matchId: string): Promise<void> {
    const board = await this.buildBoard(matchId);
    const previous = this.lastBoards.get(matchId);
    this.lastBoards.set(matchId, board);

    const fingerprint = (b?: OddsBoard) => (b ? JSON.stringify({ f: b.feed && { ...b.feed, fetchedAt: 0 }, m: b.markets }) : '');
    if (fingerprint(previous) === fingerprint(board)) return;

    redis.set(RedisKeys.cricketBoard(matchId), JSON.stringify(board), 'EX', BOARD_TTL_SECONDS).catch(() => {});
    await publish(RedisKeys.cricketOddsChannel(matchId), { type: 'odds', board });
  }

  private async housekeeping(): Promise<void> {
    this.tick++;
    for (const [matchId, t] of this.tracked) {
      const { status } = t.snapshot;
      if (status === 'completed' || status === 'abandoned') {
        // Keep tracking until every market on the match is settled.
        const open = await prisma.cricketMarket.count({ where: { matchId, status: { in: ['ACTIVE', 'SUSPENDED'] } } });
        if (open === 0) {
          this.tracked.delete(matchId);
          this.lastBoards.delete(matchId);
          continue;
        }
      }
      if (status === 'upcoming' && this.tick % UPCOMING_EVERY_N_TICKS !== 0) continue;
      await this.withLock(matchId, () => this.process(t.snapshot, false)).catch((e) =>
        console.warn(`[BettingEngine] housekeeping ${matchId}:`, e.message)
      );
    }
  }

  /** Matches with unsettled markets that the live feed no longer reports (used by the settlement sweeper). */
  async matchesAwaitingSettlement(excludeIds: Set<string>, olderThanMs: number): Promise<string[]> {
    const rows = await prisma.cricketMarket.findMany({
      where: {
        status: { in: ['ACTIVE', 'SUSPENDED'] },
        match: { startTime: { lt: new Date(Date.now() - olderThanMs) } },
      },
      select: { matchId: true },
      distinct: ['matchId'],
    });
    return rows.map((r) => r.matchId).filter((id) => !excludeIds.has(id));
  }
}

export const bettingEngine = new BettingEngine();
