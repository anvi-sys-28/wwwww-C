import Fastify from 'fastify';
import cors from '@fastify/cors';
import { config } from './config.js';
import { redis } from './redis.js';
import { casinoRoutes } from './routes/casino.js';
import { matchRoutes } from './routes/matches.js';
import { cricketBettingRoutes } from './routes/cricket-betting.js';
import { bettingEngine } from './betting/bettingEngine.js';
import { MatchIngestionWorker } from './worker/match-ingestion.js';

const server = Fastify({
  logger: {
    level: config.NODE_ENV === 'production' ? 'info' : 'debug',
  },
});

// CORS: public data (odds, SSE, health) is readable from any origin, but credentialed requests
// (session cookies) are only honoured for the configured frontend origins.
const credentialedOrigins = new Set(
  [config.WEB_ORIGIN, config.FRONTEND_URL]
    .flatMap((v) => v.split(','))
    .map((v) => v.trim().replace(/\/$/, ''))
    .filter(Boolean)
);
await server.register(cors, {
  delegator: (req, cb) => {
    const origin = req.headers.origin;
    cb(null, {
      origin: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      credentials: Boolean(origin && credentialedOrigins.has(origin)),
    });
  },
});

// Health check endpoint for Railway and monitoring
server.get('/health', async () => {
  let redisStatus = 'disconnected';
  try {
    const ping = await redis.ping();
    if (ping === 'PONG') redisStatus = 'healthy';
  } catch (err: any) {
    redisStatus = `error: ${err.message}`;
  }

  return {
    status: 'ok',
    service: 'cricket-backend-railway',
    environment: config.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    redis: redisStatus,
  };
});

server.get('/healthz', async () => ({ status: 'ok' }));

// Register routes
await server.register(casinoRoutes);
await server.register(matchRoutes);
await server.register(cricketBettingRoutes);

// Match ingestion drives the betting engine: markets are created, repriced and settled from the
// feed, so the worker must run server-side (bets can't depend on a browser polling).
let ingestionWorker: MatchIngestionWorker | null = null;
if (config.INGESTION_ENABLED) {
  try {
    ingestionWorker = new MatchIngestionWorker();
    bettingEngine.start();
    ingestionWorker.start().catch((e: any) => console.error('⚠️ [Backend] Ingestion worker failed to start:', e.message));
    console.log('🏏 [Backend] Match ingestion worker started.');
  } catch (e: any) {
    console.warn('⚠️ [Backend] Ingestion worker notice:', e.message);
  }
} else {
  console.log('⏸️ [Backend] INGESTION_ENABLED=false: worker and betting engine not started.');
}

const shutdown = async (signal: string) => {
  console.log(`[Backend] ${signal} received, shutting down.`);
  ingestionWorker?.stop();
  bettingEngine.stop();
  await server.close().catch(() => {});
  process.exit(0);
};
process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));

// Start Server
const start = async () => {
  try {
    const port = Number(process.env.BACKEND_PORT) || 4001;
    const host = config.HOST || '0.0.0.0';

    await server.listen({ port, host });
    console.log(`🚀 [Railway Backend] Server running on http://${host}:${port}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();
