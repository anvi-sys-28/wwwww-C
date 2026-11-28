import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(4001),
  HOST: z.string().default('0.0.0.0'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  DATABASE_URL: z
    .string()
    .default('postgresql://cricket:cricket_secret@localhost:5433/livecricket?schema=public'),
  WEB_ORIGIN: z.string().default('http://localhost:3001'),
  FRONTEND_URL: z.string().optional().default(''),
  CRICKET_PROVIDER: z.enum(['mock', 'cricketdata', 'roanuz', 'sportradar']).default('cricketdata'),
  CRICKET_API_KEY: z.string().optional().default(''),
  CRICKET_API_KEYS: z.string().optional().default(''),
  CRICKET_DATA_API_KEY: z.string().optional().default(''),
  PROVIDER_DAILY_BUDGET: z.coerce.number().default(300),
  PROVIDER_SAFETY_MARGIN: z.coerce.number().default(0.8),
  POLL_INTERVAL_LIVE_MS: z.coerce.number().default(2000),
  POLL_INTERVAL_MS: z.coerce.number().default(2000),
  // HMAC key for casino session tokens. Must match the frontend's AUTH_SECRET; required in production.
  AUTH_SECRET: z.string().min(32, 'AUTH_SECRET must be at least 32 characters').optional(),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  // Base URL of the IPL win predictor JSON API (ml/ipl-win-predictor/api.py, `npm run predictor`). Empty disables the ML blend.
  IPL_PREDICTOR_URL: z.string().default(''),
  INGESTION_ENABLED: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),

  // Cricket betting
  BETTING_MARGIN_PREMATCH: z.coerce.number().min(0).max(0.3).default(0.05),
  BETTING_MARGIN_INPLAY: z.coerce.number().min(0).max(0.3).default(0.07),
  BETTING_MARGIN_OVER: z.coerce.number().min(0).max(0.3).default(0.08),
  BETTING_MIN_STAKE: z.coerce.number().int().positive().default(10),
  BETTING_MAX_STAKE: z.coerce.number().int().positive().default(50_000),
  BETTING_MAX_PAYOUT: z.coerce.number().int().positive().default(500_000),
  // House exposure on a single outcome beyond which new bets on it are refused
  BETTING_MAX_MARKET_LIABILITY: z.coerce.number().int().positive().default(2_000_000),
  // Net exposure at which the liability skew reaches its maximum
  BETTING_LIABILITY_SCALE: z.coerce.number().positive().default(200_000),
  BETTING_MAX_SKEW: z.coerce.number().min(0).max(0.5).default(0.1),
  // In-play markets suspend if the feed hasn't updated within this window
  BETTING_MAX_FEED_AGE_MS: z.coerce.number().int().positive().default(240_000),
  // Markets stay suspended this long after a wicket / innings change
  BETTING_EVENT_COOLDOWN_MS: z.coerce.number().int().nonnegative().default(20_000),
  // Pre-match markets close this long before the scheduled start (toss is ~30 min before)
  BETTING_PREMATCH_CLOSE_MS: z.coerce.number().int().nonnegative().default(35 * 60_000),
  ML_PREDICTOR_WEIGHT: z.coerce.number().min(0).max(1).default(0.6),
  ML_PREDICTOR_TIMEOUT_MS: z.coerce.number().int().positive().default(2500),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid backend environment variables:', parsed.error.format());
  process.exit(1);
}

if (parsed.data.NODE_ENV === 'production' && !parsed.data.AUTH_SECRET) {
  console.error('❌ AUTH_SECRET is required in production (use the same value as the frontend).');
  process.exit(1);
}

export const config = parsed.data;
