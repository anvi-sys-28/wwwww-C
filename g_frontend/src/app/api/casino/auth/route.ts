import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  clearLoginFailures,
  clearSessionCookie,
  hashPassword,
  loginRetryAfter,
  recordLoginFailure,
  requireUser,
  setSessionCookie,
  signSession,
  verifyPassword,
} from '@/lib/auth/session';

// GET: the signed-in user (from the session cookie). 401 when not logged in.
export async function GET(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if (auth instanceof NextResponse) return auth;

    return NextResponse.json({
      success: true,
      user: {
        id: auth.id,
        userId: auth.userId,
        role: auth.role,
        coins: auth.coins,
        status: auth.status,
        pendingRequest: null,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Authentication error' },
      { status: 500 }
    );
  }
}

// POST: log in. Accounts are created by an admin only; unknown IDs are rejected.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, password } = body;

    if (!userId || !password) {
      return NextResponse.json(
        { success: false, error: 'User ID and password are required' },
        { status: 400 }
      );
    }

    const cleanUser = String(userId).trim();
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';
    const retryAfter = loginRetryAfter(cleanUser, ip);
    if (retryAfter > 0) {
      return NextResponse.json(
        { success: false, error: `Too many failed login attempts. Try again in ${Math.ceil(retryAfter / 60)} min.` },
        { status: 429, headers: { 'Retry-After': String(retryAfter) } }
      );
    }

    let user = await prisma.casinoUser.findFirst({ where: { userId: { equals: cleanUser, mode: 'insensitive' } } });

    const check = user ? await verifyPassword(String(password), user.password) : null;
    if (!user || !check?.ok) {
      recordLoginFailure(cleanUser, ip);
      return NextResponse.json(
        { success: false, error: 'Invalid User ID or Password. Please contact Casino Admin.' },
        { status: 401 }
      );
    }

    if (user.status === 'SUSPENDED') {
      return NextResponse.json(
        { success: false, error: 'This casino account has been suspended by Admin.' },
        { status: 403 }
      );
    }

    clearLoginFailures(cleanUser);

    // Legacy plaintext password: replace it with a hash now that we know it.
    if (check.needsRehash) {
      user = await prisma.casinoUser.update({
        where: { id: user.id },
        data: { password: await hashPassword(String(password)) },
      });
    }

    const res = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        userId: user.userId,
        role: user.role,
        coins: user.coins,
        status: user.status,
      },
    });
    setSessionCookie(res, signSession(user));
    return res;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Authentication error' },
      { status: 500 }
    );
  }
}

// DELETE: log out.
export async function DELETE() {
  const res = NextResponse.json({ success: true });
  clearSessionCookie(res);
  return res;
}
