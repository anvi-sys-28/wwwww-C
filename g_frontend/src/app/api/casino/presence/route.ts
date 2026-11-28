import { NextRequest, NextResponse } from 'next/server';
import { casinoStore } from '@/lib/casino/casinoStore';
import { getSessionUser } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { game } = body;
    // Anonymous callers get the counts; only a session user is recorded as present.
    const user = await getSessionUser(req);

    if (user && game) {
      casinoStore.touchSession(user.userId, user.userId, game);
    }

    const rouletteOnline = casinoStore.getOnlineCount('ROULETTE');
    const andarBaharOnline = casinoStore.getOnlineCount('ANDAR_BAHAR');

    const userCoins: number | undefined = user?.coins;

    return NextResponse.json({
      success: true,
      roulette: rouletteOnline,
      andarBahar: andarBaharOnline,
      userCoins,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Presence error' },
      { status: 500 }
    );
  }
}
