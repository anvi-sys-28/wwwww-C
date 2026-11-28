import { createHash, createHmac, timingSafeEqual } from 'crypto';
import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

/**
 * Casino sessions (server-only): an HS256 JWT in an httpOnly cookie, signed with AUTH_SECRET.
 *
 * The Fastify backend (g_backend/src/auth/session.ts) verifies the same token for the
 * /api/casino/* and /api/cricket/* routes it serves, so both apps must share AUTH_SECRET.
 * The token only names the user; role and status are re-read from Postgres on every request,
 * and `pv` (a fingerprint of the stored password hash) revokes sessions when the password changes.
 */

export const SESSION_COOKIE = 'playin_session';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const BCRYPT_ROUNDS = 12;
// Shared with the backend so local dev works without configuring a secret. Never used in production.
const DEV_SECRET = 'playin-dev-only-auth-secret-do-not-use-in-production';

interface SessionClaims {
  sub: string; // CasinoUser.id
  uid: string; // CasinoUser.userId (informational)
  pv: string; // password fingerprint
  iat: number;
  exp: number;
}

export interface SessionUser {
  id: string;
  userId: string;
  role: 'ADMIN' | 'USER';
  coins: number;
  status: 'ACTIVE' | 'SUSPENDED';
}

function secret(): string {
  const configured = process.env.AUTH_SECRET;
  if (configured) {
    if (configured.length < 32) throw new Error('AUTH_SECRET must be at least 32 characters');
    return configured;
  }
  if (process.env.NODE_ENV === 'production') throw new Error('AUTH_SECRET is not configured');
  return DEV_SECRET;
}

function sign(data: string): Buffer {
  return createHmac('sha256', secret()).update(data).digest();
}

function passwordFingerprint(storedPassword: string): string {
  return createHash('sha256').update(storedPassword).digest('hex').slice(0, 16);
}

export function signSession(user: { id: string; userId: string; password: string }): string {
  const now = Math.floor(Date.now() / 1000);
  const claims: SessionClaims = { sub: user.id, uid: user.userId, pv: passwordFingerprint(user.password), iat: now, exp: now + SESSION_TTL_SECONDS };
  const head = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(claims)).toString('base64url');
  return `${head}.${body}.${sign(`${head}.${body}`).toString('base64url')}`;
}

function verifyToken(token: string): SessionClaims | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [head, body, sig] = parts;
  const expected = sign(`${head}.${body}`);
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    if (JSON.parse(Buffer.from(head, 'base64url').toString()).alg !== 'HS256') return null;
    const claims = JSON.parse(Buffer.from(body, 'base64url').toString()) as SessionClaims;
    if (typeof claims.sub !== 'string' || typeof claims.pv !== 'string' || typeof claims.exp !== 'number') return null;
    if (claims.exp <= Math.floor(Date.now() / 1000)) return null;
    return claims;
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------ Passwords ---

export const isBcryptHash = (stored: string) => /^\$2[aby]\$\d{2}\$/.test(stored);

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

/** Checks a password against a bcrypt hash, or against a legacy plaintext value (constant-time). */
export async function verifyPassword(plain: string, stored: string): Promise<{ ok: boolean; needsRehash: boolean }> {
  if (isBcryptHash(stored)) return { ok: await bcrypt.compare(plain, stored), needsRehash: false };
  const a = createHash('sha256').update(plain).digest();
  const b = createHash('sha256').update(stored).digest();
  return { ok: stored.length > 0 && timingSafeEqual(a, b), needsRehash: true };
}

// ----------------------------------------------------------- Login throttling ---
// In-memory, per process: a brake on password guessing, not a distributed lockout service.

const LOGIN_WINDOW_MS = 15 * 60_000;
const MAX_FAILS_PER_ACCOUNT = 10;
const MAX_FAILS_PER_IP = 30;
const loginFailures = new Map<string, { count: number; resetAt: number }>();

function throttleKeys(userId: string, ip: string): Array<[string, number]> {
  return [
    [`u:${userId.trim().toLowerCase()}`, MAX_FAILS_PER_ACCOUNT],
    [`ip:${ip}`, MAX_FAILS_PER_IP],
  ];
}

/** Seconds the caller must wait before another login attempt, or 0. */
export function loginRetryAfter(userId: string, ip: string): number {
  const now = Date.now();
  let wait = 0;
  for (const [key, max] of throttleKeys(userId, ip)) {
    const entry = loginFailures.get(key);
    if (!entry) continue;
    if (entry.resetAt <= now) loginFailures.delete(key);
    else if (entry.count >= max) wait = Math.max(wait, Math.ceil((entry.resetAt - now) / 1000));
  }
  return wait;
}

export function recordLoginFailure(userId: string, ip: string): void {
  const now = Date.now();
  if (loginFailures.size > 10_000) {
    for (const [key, entry] of loginFailures) if (entry.resetAt <= now) loginFailures.delete(key);
  }
  for (const [key] of throttleKeys(userId, ip)) {
    const entry = loginFailures.get(key);
    if (entry && entry.resetAt > now) entry.count++;
    else loginFailures.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  }
}

/** A successful login clears the account's counter (the IP counter keeps running). */
export function clearLoginFailures(userId: string): void {
  loginFailures.delete(throttleKeys(userId, '')[0][0]);
}

// -------------------------------------------------------------------- Cookies ---

export function setSessionCookie(res: NextResponse, token: string) {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 0 });
}

// --------------------------------------------------------------- Route guards ---

/** Resolves the signed-in user from the session cookie, or null. */
export async function getSessionUser(req: NextRequest): Promise<SessionUser | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const claims = verifyToken(token);
  if (!claims) return null;

  const user = await prisma.casinoUser.findUnique({ where: { id: claims.sub } });
  if (!user || passwordFingerprint(user.password) !== claims.pv) return null;
  return {
    id: user.id,
    userId: user.userId,
    role: user.role === 'ADMIN' ? 'ADMIN' : 'USER',
    coins: user.coins,
    status: user.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE',
  };
}

/**
 * The active session user, or a 401/403 response to return as-is:
 *   const auth = await requireUser(req);
 *   if (auth instanceof NextResponse) return auth;
 */
export async function requireUser(req: NextRequest): Promise<SessionUser | NextResponse> {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ success: false, error: 'UNAUTHORIZED', message: 'Please log in to continue.' }, { status: 401 });
  }
  if (user.status !== 'ACTIVE') {
    return NextResponse.json(
      { success: false, error: 'USER_SUSPENDED', message: 'This casino account has been suspended by Admin.' },
      { status: 403 }
    );
  }
  return user;
}

/** Like requireUser, but the account must also be an ADMIN. */
export async function requireAdmin(req: NextRequest): Promise<SessionUser | NextResponse> {
  const auth = await requireUser(req);
  if (auth instanceof NextResponse) return auth;
  if (auth.role !== 'ADMIN') {
    return NextResponse.json({ success: false, error: 'FORBIDDEN', message: 'Admin access required.' }, { status: 403 });
  }
  return auth;
}
