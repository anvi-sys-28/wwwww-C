import { NextRequest, NextResponse } from 'next/server';
import { casinoStore, SettlementError } from '@/lib/casino/casinoStore';
import { requireUser } from '@/lib/auth/session';

// The result is worked out on the server from the bets registered in /live. Only `roundId` is read
// from the body; any won/payout/wager/details the client sends are ignored.
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(req);
    if (user instanceof NextResponse) return user;

    const body = await req.json().catch(() => ({}));

    const { newBalance, betRecord, wager, payout, won, alreadySettled } = await casinoStore.settleRound({
      userId: user.userId,
      game: 'ROULETTE',
      roundId: Number(body?.roundId),
    });

    return NextResponse.json({
      success: true,
      newBalance,
      roundId: betRecord.roundId,
      winningNumber: betRecord.details?.winningNumber,
      wager,
      payout,
      won,
      winningBets: betRecord.details?.winningBets ?? [],
      alreadySettled,
      betRecord,
    });
  } catch (err: any) {
    if (err instanceof SettlementError) {
      return NextResponse.json({ success: false, error: err.code, message: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { success: false, error: err?.message || 'Error settling roulette round' },
      { status: 500 }
    );
  }
}
