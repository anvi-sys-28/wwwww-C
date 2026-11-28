import { NextRequest, NextResponse } from 'next/server';
import { LIVE_AB_TIMING, getLiveAndarBaharState } from '@/lib/andar-bahar/liveAndarBaharSync';
import { casinoStore } from '@/lib/casino/casinoStore';
import { roundRandom } from '@/lib/casino/roundRandom';
import { getSessionUser, requireUser } from '@/lib/auth/session';

// Bets are accepted through the 5s betting phase plus a short grace period for the client's post to arrive.
function bettingOpen(roundId: number, now = Date.now()): boolean {
  return roundId === Math.floor(now / LIVE_AB_TIMING.TOTAL_CYCLE_MS) && now % LIVE_AB_TIMING.TOTAL_CYCLE_MS < LIVE_AB_TIMING.BETS_CLOSE_MS;
}

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (user) {
      casinoStore.touchSession(user.userId, user.userId, 'ANDAR_BAHAR');
    }

    const now = Date.now();
    const roundId = Math.floor(now / 20000);

    // Fetch REAL bets placed by players for this round. Settlement computes the outcome from the same list,
    // so every bet is counted exactly once.
    const roomBetsFormatted = casinoStore.getAndarBaharRoomBets(roundId);
    const onlineInfo = casinoStore.getOnlineCount('ANDAR_BAHAR');

    const state = getLiveAndarBaharState(now, undefined, roomBetsFormatted, roundRandom('ANDAR_BAHAR', roundId));
    // The outcome stays secret while bets are open: showing it would let a bet pick the winner.
    const outcomeFinal = !bettingOpen(roundId, now);

    return NextResponse.json({
      success: true,
      serverTime: now,
      round: {
        ...state,
        outcomeFinal,
        ...(outcomeFinal
          ? {}
          : {
              openingCard: null,
              dealtSteps: [],
              currentStepIndex: 0,
              andarCards: [],
              baharCards: [],
              winningSide: null,
              matchingCard: null,
            }),
        roomBets: roomBetsFormatted,
        activePlayersCount: onlineInfo.count,
        onlinePlayers: onlineInfo.players,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to fetch live Andar Bahar state' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(req);
    if (user instanceof NextResponse) return user;

    const body = await req.json();
    const roundId = Number(body?.roundId);
    const side = body?.side;
    const wager = Number(body?.amount);

    // Settlement pays out on what is registered here, so the bet must be a real side and a positive whole amount.
    if (!roundId || (side !== 'ANDAR' && side !== 'BAHAR') || !Number.isSafeInteger(wager) || wager <= 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'INVALID_BET',
          message: 'roundId, side (ANDAR or BAHAR) and a positive whole amount are required.',
        },
        { status: 400 }
      );
    }

    if (!bettingOpen(roundId)) {
      return NextResponse.json(
        { success: false, error: 'BETS_CLOSED', message: 'Betting is closed for this round.' },
        { status: 403 }
      );
    }

    const cleanUser = user.userId;
    const playerName = user.userId;

    // Deduct coins from authentic user balance in casinoStore!
    let newBalance: number;
    try {
      newBalance = await casinoStore.deductCoinsForBet(cleanUser, wager, 'ANDAR_BAHAR', roundId);
    } catch (e: any) {
      return NextResponse.json(
        { success: false, error: 'INSUFFICIENT_COINS', message: e.message },
        { status: 400 }
      );
    }

    // Betting may have closed while the coins were being taken. A bet registered after that could change a
    // round someone has already settled, so give the coins back instead.
    const now = Date.now();
    if (!bettingOpen(roundId, now)) {
      newBalance = await casinoStore.refundBet(cleanUser, wager, 'ANDAR_BAHAR', roundId);
      return NextResponse.json(
        { success: false, error: 'BETS_CLOSED', message: 'Betting closed before the bet was placed; it was refunded.', newBalance },
        { status: 403 }
      );
    }

    casinoStore.touchSession(cleanUser, playerName || cleanUser, 'ANDAR_BAHAR');

    casinoStore.registerAndarBaharBet(roundId, {
      userId: cleanUser,
      playerName: playerName || cleanUser,
      side,
      amount: wager,
      placedAt: now,
    });

    return NextResponse.json({
      success: true,
      message: `Accepted live Andar Bahar bet of ${wager} coins on ${side} for round #${roundId}`,
      newBalance,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to process live bet' },
      { status: 500 }
    );
  }
}
