import { NextRequest, NextResponse } from 'next/server';
import { casinoStore } from '@/lib/casino/casinoStore';
import { requireUser } from '@/lib/auth/session';
import { prisma } from '@/lib/db';

// The session user's own profile: balance, recent bets, coin transactions and refill requests.
export async function GET(req: NextRequest) {
  try {
    const user = await requireUser(req);
    if (user instanceof NextResponse) return user;

    const [bets, transactions, requests] = await Promise.all([
      casinoStore.getUserBets(user.userId, 100),
      casinoStore.getUserTransactions(user.userId, 100),
      prisma.coinRequest.findMany({ where: { casinoUserId: user.id }, orderBy: { createdAt: 'desc' }, take: 20 }),
    ]);

    return NextResponse.json({
      success: true,
      user: { id: user.id, userId: user.userId, role: user.role, coins: user.coins, status: user.status },
      bets,
      transactions,
      requests: requests.map((r) => ({
        id: r.id,
        requestedAmount: r.requestedAmount,
        allocatedAmount: r.allocatedAmount,
        status: r.status,
        reason: r.reason,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Error fetching history' },
      { status: 500 }
    );
  }
}
