import { NextRequest, NextResponse } from 'next/server';
import { casinoStore } from '@/lib/casino/casinoStore';
import { requireUser } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser(req);
    if (user instanceof NextResponse) return user;

    return NextResponse.json({
      success: true,
      userId: user.userId,
      coins: user.coins,
      role: user.role,
      status: user.status,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Error fetching balance' },
      { status: 500 }
    );
  }
}
