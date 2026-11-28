import { NextRequest, NextResponse } from 'next/server';
import { casinoStore } from '@/lib/casino/casinoStore';
import { requireAdmin } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdmin(req);
    if (admin instanceof NextResponse) return admin;

    const rawUsers = await casinoStore.getAllUsers();
    const rouletteStats = await casinoStore.getGameStats('ROULETTE');
    const andarBaharStats = await casinoStore.getGameStats('ANDAR_BAHAR');

    const users = await Promise.all(rawUsers.map(async (u) => {
      const userBets = await casinoStore.getUserBets(u.userId);
      const wins = userBets.filter((b) => b.won).length;
      const losses = userBets.filter((b) => !b.won).length;
      const totalWagered = userBets.reduce((acc, b) => acc + b.betAmount, 0);
      const totalPayout = userBets.reduce((acc, b) => acc + b.payout, 0);

      return {
        id: u.id,
        userId: u.userId,
        role: u.role,
        coins: u.coins,
        status: u.status,
        createdAt: u.createdAt,
        totalGames: userBets.length,
        wins,
        losses,
        winRate: userBets.length > 0 ? Math.round((wins / userBets.length) * 100) : 0,
        totalWagered,
        totalPayout,
        netPnL: totalPayout - totalWagered,
        gamesBreakdown: {
          roulette: userBets.filter((b) => b.game === 'ROULETTE').length,
          andarBahar: userBets.filter((b) => b.game === 'ANDAR_BAHAR').length,
        },
        pendingRequestsCount: 0,
      };
    }));

    return NextResponse.json({
      success: true,
      users,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Error fetching users' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin(req);
    if (admin instanceof NextResponse) return admin;

    const body = await req.json();
    const { userId, password, initialCoins } = body;

    if (!userId || !password) {
      return NextResponse.json(
        { success: false, error: 'User ID and password are required' },
        { status: 400 }
      );
    }

    const newUser = await casinoStore.createUser(userId, password, Number(initialCoins) || 0);

    return NextResponse.json({
      success: true,
      user: newUser,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to create user' },
      { status: 400 }
    );
  }
}
