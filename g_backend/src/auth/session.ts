import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { config } from '../config.js';
import { prisma } from '../db.js';

/**
 * Casino sessions: an HS256 JWT in an httpOnly cookie, signed with AUTH_SECRET.
 *
 * The Next.js frontend issues and verifies the same token (g_frontend/src/lib/auth), so both apps
 * must share AUTH_SECRET. The token only names the user; role and status are re-read from Postgres
 * on every request, and `pv` (a fingerprint of the stored password hash) revokes all sessions when
 * the password changes.
 */

export const SESSION_COOKIE = 'playin_session';
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

const BCRYPT_ROUNDS = 12;
// Shared with the frontend so local dev works without configuring a secret. Never used in production.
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
  status: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    casinoUser?: SessionUser;
  }
}

function secret(): string {
  if (config.AUTH_SECRET) return config.AUTH_SECRET;
  if (config.NODE_ENV === 'production') throw new Error('AUTH_SECRET is not configured');
  return DEV_SECRET;
}

function sign(data: string): Buffer {
  return createHmac('sha256', secret()).update(data).digest();
}

export function passwordFingerprint(storedPassword: string): string {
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

function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === name) return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return null;
}

function cookieAttributes(maxAge: number): string {
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${config.NODE_ENV === 'production' ? '; Secure' : ''}`;
}

export function setSessionCookie(reply: FastifyReply, token: string) {
  reply.header('Set-Cookie', `${SESSION_COOKIE}=${token}; ${cookieAttributes(SESSION_TTL_SECONDS)}`);
}

export function clearSessionCookie(reply: FastifyReply) {
  reply.header('Set-Cookie', `${SESSION_COOKIE}=; ${cookieAttributes(0)}`);
}

// ---------------------------------------------------------------- Middleware ---

/** Resolves the signed-in user from the session cookie (or `Authorization: Bearer`), or null. */
export async function getSessionUser(request: FastifyRequest): Promise<SessionUser | null> {
  const auth = request.headers.authorization;
  const token = auth?.startsWith('Bearer ') ? auth.slice(7) : readCookie(request.headers.cookie, SESSION_COOKIE);
  if (!token) return null;
  const claims = verifyToken(token);
  if (!claims) return null;

  const user = await prisma.casinoUser.findUnique({ where: { id: claims.sub } });
  if (!user || passwordFingerprint(user.password) !== claims.pv) return null;
  return { id: user.id, userId: user.userId, role: user.role === 'ADMIN' ? 'ADMIN' : 'USER', coins: user.coins, status: user.status };
}

/** preHandler: 401 without a valid session, 403 for suspended accounts. Sets `request.casinoUser`. */
export async function requireSession(request: FastifyRequest, reply: FastifyReply) {
  const user = await getSessionUser(request);
  if (!user) return reply.status(401).send({ success: false, error: 'UNAUTHORIZED', message: 'Please log in to continue.' });
  if (user.status !== 'ACTIVE') {
    return reply.status(403).send({ success: false, error: 'USER_SUSPENDED', message: 'This casino account has been suspended by Admin.' });
  }
  request.casinoUser = user;
}

/** preHandler: like requireSession, but the account must also be an ADMIN. */
export async function requireAdminSession(request: FastifyRequest, reply: FastifyReply) {
  await requireSession(request, reply);
  if (reply.sent) return reply;
  if (request.casinoUser?.role !== 'ADMIN') {
    return reply.status(403).send({ success: false, error: 'FORBIDDEN', message: 'Admin access required.' });
  }
}

/** The user a requireSession preHandler authenticated. */
export function sessionUser(request: FastifyRequest): SessionUser {
  if (!request.casinoUser) throw new Error('sessionUser() called on a route without requireSession');
  return request.casinoUser;
}
