import { FastifyInstance, FastifyPluginAsync, FastifyReply } from 'fastify';
import { z, ZodError } from 'zod';
import { requireAdminSession, requireSession, sessionUser } from '../auth/session.js';
import { prisma } from '../db.js';
import { bettingEngine } from '../betting/bettingEngine.js';
import { ListBetsSchema, PlaceBetSchema, listBets, placeBet } from '../betting/betService.js';
import { BetError } from '../betting/errors.js';
import { getLiabilities, netExposures } from '../betting/oddsEngine.js';
import { settleMarket } from '../betting/settlement.js';

function sendError(reply: FastifyReply, err: unknown) {
  if (err instanceof BetError) {
    return reply.status(err.status).send({ success: false, error: err.code, message: err.message, ...err.details });
  }
  if (err instanceof ZodError) {
    return reply.status(400).send({
      success: false,
      error: 'VALIDATION',
      message: err.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; '),
    });
  }
  const message = err instanceof Error ? err.message : 'Unexpected error';
  console.error('[CricketBetting] Unhandled error:', message);
  return reply.status(500).send({ success: false, error: 'INTERNAL', message });
}

const MarketParams = z.object({ marketId: z.string().min(1) });

export const cricketBettingRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  // Live odds board for a match (same payload the SSE `odds` event carries).
  fastify.get('/api/cricket/matches/:matchId/markets', async (request, reply) => {
    try {
      const { matchId } = z.object({ matchId: z.string().min(1) }).parse(request.params);
      reply.header('Cache-Control', 'no-store');
      return { success: true, ...(await bettingEngine.getBoard(matchId)) };
    } catch (err) {
      return sendError(reply, err);
    }
  });

  // The bettor is always the session user; any userId in the body or query is ignored.
  fastify.post('/api/cricket/bets', { preHandler: requireSession }, async (request, reply) => {
    try {
      const input = PlaceBetSchema.parse(request.body ?? {});
      const result = await placeBet(sessionUser(request).id, input);
      return reply.status(result.duplicate ? 200 : 201).send({ success: true, ...result });
    } catch (err) {
      return sendError(reply, err);
    }
  });

  fastify.get('/api/cricket/bets', { preHandler: requireSession }, async (request, reply) => {
    try {
      const query = ListBetsSchema.parse(request.query ?? {});
      reply.header('Cache-Control', 'no-store');
      return { success: true, ...(await listBets(sessionUser(request).id, query)) };
    } catch (err) {
      return sendError(reply, err);
    }
  });

  // ---------------------------------------------------------------- Admin ---
  // Every admin route requires a session whose account has role ADMIN.

  // Markets with house exposure per outcome.
  fastify.get('/api/cricket/admin/markets', { preHandler: requireAdminSession }, async (request, reply) => {
    try {
      const { matchId, status } = z
        .object({ matchId: z.string().optional(), status: z.enum(['ACTIVE', 'SUSPENDED', 'SETTLED', 'VOID']).optional() })
        .parse(request.query ?? {});
      const markets = await prisma.cricketMarket.findMany({
        where: { matchId, status },
        include: { odds: true, match: { select: { title: true } } },
        orderBy: [{ updatedAt: 'desc' }],
        take: 200,
      });
      const withExposure = await Promise.all(
        markets.map(async (m) => {
          const liabilities = await getLiabilities(m.id, m.odds);
          const outcomes = m.odds.map((o) => o.outcome);
          const exposures = netExposures(outcomes, liabilities);
          return {
            ...m,
            exposure: Object.fromEntries(outcomes.map((o, i) => [o, exposures[i]])),
            totalStaked: m.odds.reduce((acc, o) => acc + o.totalStaked, 0),
          };
        })
      );
      return { success: true, markets: withExposure };
    } catch (err) {
      return sendError(reply, err);
    }
  });

  // Manual settlement — for when the feed can't resolve a result (e.g. unparseable winner).
  fastify.post('/api/cricket/admin/markets/:marketId/settle', { preHandler: requireAdminSession }, async (request, reply) => {
    try {
      const { marketId } = MarketParams.parse(request.params);
      const body = z.object({ winningOutcome: z.string().min(1), note: z.string().max(200).optional() }).parse(request.body ?? {});
      const summary = await settleMarket(marketId, {
        kind: 'SETTLE',
        winningOutcome: body.winningOutcome,
        note: body.note ?? 'Settled manually by admin',
      });
      if (!summary) return reply.status(409).send({ success: false, error: 'MARKET_CLOSED', message: 'Market already settled or not found' });
      bettingEngine.requestReprice(summary.matchId);
      return { success: true, summary };
    } catch (err) {
      return sendError(reply, err);
    }
  });

  fastify.post('/api/cricket/admin/markets/:marketId/void', { preHandler: requireAdminSession }, async (request, reply) => {
    try {
      const { marketId } = MarketParams.parse(request.params);
      const body = z.object({ note: z.string().max(200).optional() }).parse(request.body ?? {});
      const summary = await settleMarket(marketId, { kind: 'VOID', note: body.note ?? 'Voided by admin' });
      if (!summary) return reply.status(409).send({ success: false, error: 'MARKET_CLOSED', message: 'Market already settled or not found' });
      bettingEngine.requestReprice(summary.matchId);
      return { success: true, summary };
    } catch (err) {
      return sendError(reply, err);
    }
  });

  // Manual suspend / resume. A MANUAL suspension is never lifted by the engine.
  fastify.post('/api/cricket/admin/markets/:marketId/suspend', { preHandler: requireAdminSession }, async (request, reply) => {
    try {
      const { marketId } = MarketParams.parse(request.params);
      const { suspended } = z.object({ suspended: z.boolean() }).parse(request.body ?? {});
      const market = await prisma.cricketMarket.findUnique({ where: { id: marketId } });
      if (!market) throw new BetError('MARKET_NOT_FOUND', 'Market not found', 404);
      if (market.status === 'SETTLED' || market.status === 'VOID') throw new BetError('MARKET_CLOSED', 'Market is closed', 409);

      await prisma.cricketMarket.update({
        where: { id: marketId },
        // Resuming clears the flag; the engine decides on the next pass whether it can actually open.
        data: suspended ? { status: 'SUSPENDED', suspendReason: 'MANUAL' } : { suspendReason: null },
      });
      bettingEngine.requestReprice(market.matchId);
      return { success: true };
    } catch (err) {
      return sendError(reply, err);
    }
  });
};
