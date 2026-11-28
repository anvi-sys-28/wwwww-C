import { config } from '../config.js';
import { CircuitBreaker } from '../providers/circuit-breaker.js';
import type { BettingSnapshot, Side } from './types.js';

/**
 * Client for the IPL-Win-Predictor model (scikit-learn logistic regression).
 *
 * The Streamlit UI has no HTTP API, so the predictor ships a small JSON
 * service (`ml/ipl-win-predictor/api.py`, `POST /predict`, `npm run predictor`) that loads the same
 * `pipe.pkl`. The model is only valid for a T20 second-innings chase between
 * the 8 IPL franchises it was trained on, in one of its known host cities —
 * for anything else this returns null and the caller falls back to the
 * resource-based engine.
 */

// Model vocabulary (exactly as in app.py) keyed by every name we may see from providers.
const TEAM_ALIASES: Record<string, string> = {
  'sunrisers hyderabad': 'Sunrisers Hyderabad',
  'mumbai indians': 'Mumbai Indians',
  'royal challengers bangalore': 'Royal Challengers Bangalore',
  'royal challengers bengaluru': 'Royal Challengers Bangalore',
  'kolkata knight riders': 'Kolkata Knight Riders',
  'kings xi punjab': 'Kings XI Punjab',
  'punjab kings': 'Kings XI Punjab',
  'chennai super kings': 'Chennai Super Kings',
  'rajasthan royals': 'Rajasthan Royals',
  'delhi capitals': 'Delhi Capitals',
  'delhi daredevils': 'Delhi Capitals',
};

const CITIES = [
  'Hyderabad', 'Bangalore', 'Mumbai', 'Indore', 'Kolkata', 'Delhi', 'Chandigarh', 'Jaipur', 'Chennai',
  'Cape Town', 'Port Elizabeth', 'Durban', 'Centurion', 'East London', 'Johannesburg', 'Kimberley',
  'Bloemfontein', 'Ahmedabad', 'Cuttack', 'Nagpur', 'Dharamsala', 'Visakhapatnam', 'Pune', 'Raipur',
  'Ranchi', 'Abu Dhabi', 'Sharjah', 'Mohali', 'Bengaluru',
];

function modelTeam(name: string): string | null {
  return TEAM_ALIASES[name.trim().toLowerCase()] ?? null;
}

function modelCity(snapshot: BettingSnapshot): string | null {
  const haystack = `${snapshot.city} ${snapshot.venue}`.toLowerCase();
  return CITIES.find((c) => haystack.includes(c.toLowerCase())) ?? null;
}

const breaker = new CircuitBreaker({
  failureThreshold: 3,
  recoveryTimeMs: 60_000,
  timeoutMs: config.ML_PREDICTOR_TIMEOUT_MS,
});

// Same inputs => same answer; avoids re-hitting the service on every housekeeping tick.
const cache = new Map<string, { value: number | null; expiresAt: number }>();
const CACHE_TTL_MS = 60_000;

export interface MlPrediction {
  battingSide: Side;
  battingWinProb: number; // 0..1
}

export async function predictChaseWinProbability(snapshot: BettingSnapshot): Promise<MlPrediction | null> {
  if (!config.IPL_PREDICTOR_URL || snapshot.format !== 'T20' || snapshot.status !== 'live') return null;

  const [first, second] = snapshot.innings;
  if (!first?.isComplete || !second || second.isComplete || !second.battingSide) return null;
  if (second.balls < 1 || second.balls >= 120 || second.wickets >= 10) return null;

  const batting = second.battingSide === 'TEAM_A' ? snapshot.teamA : snapshot.teamB;
  const bowling = second.battingSide === 'TEAM_A' ? snapshot.teamB : snapshot.teamA;
  const battingTeam = modelTeam(batting.name);
  const bowlingTeam = modelTeam(bowling.name);
  const city = modelCity(snapshot);
  if (!battingTeam || !bowlingTeam || !city) return null;

  const target = first.runs + 1;
  if (second.runs >= target) return null;

  const body = {
    batting_team: battingTeam,
    bowling_team: bowlingTeam,
    city,
    target,
    score: second.runs,
    balls_bowled: second.balls,
    wickets_out: second.wickets,
  };
  const key = JSON.stringify(body);
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.value === null ? null : { battingSide: second.battingSide, battingWinProb: hit.value };
  }

  let value: number | null = null;
  try {
    value = await breaker.execute(async () => {
      const res = await fetch(`${config.IPL_PREDICTOR_URL.replace(/\/$/, '')}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: key,
        signal: AbortSignal.timeout(config.ML_PREDICTOR_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`predictor HTTP ${res.status}`);
      const json = (await res.json()) as { batting_team_win?: number };
      const p = Number(json.batting_team_win);
      if (!Number.isFinite(p) || p < 0 || p > 1) throw new Error('predictor returned an invalid probability');
      return p;
    });
  } catch {
    // Breaker open, timeout, or bad payload: fall back to the resource engine.
    value = null;
  }

  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  if (cache.size > 500) cache.delete(cache.keys().next().value!);
  return value === null ? null : { battingSide: second.battingSide, battingWinProb: value };
}
