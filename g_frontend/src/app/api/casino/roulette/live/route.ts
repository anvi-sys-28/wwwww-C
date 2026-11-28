import { NextRequest, NextResponse } from 'next/server';
import { LIVE_TIMING, getLiveRoundState } from '@/lib/roulette/liveRouletteSync';
import { PAYOUT_RATIO_BY_COVERAGE } from '@/lib/roulette/rouletteEngine';
import { casinoStore } from '@/lib/casino/casinoStore';
import { roundRandom } from '@/lib/casino/roundRandom';
import { getSessionUser, requireUser } from '@/lib/auth/session';

const MAX_BETS_PER_REQUEST = 100;

type ValidBet = { numbers: number[]; amount: number; label: string };

/**
 * Settlement pays out on what is registered here, so every bet must be one the table offers:
 * a positive whole amount, and distinct pockets 0-36 in a count that has a payout ratio.
 */
function parseBets(raw: unknown): ValidBet[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_BETS_PER_REQUEST) return null;
  const bets: ValidBet[] = [];
  for (const b of raw) {
    const amount = Number(b?.amount);
    const numbers = b?.numbers;
    if (!Number.isSafeInteger(amount) || amount <= 0) return null;
    if (!Array.isArray(numbers) || !(numbers.length in PAYOUT_RATIO_BY_COVERAGE)) return null;
    if (!numbers.every((n) => Number.isInteger(n) && n >= 0 && n <= 36)) return null;
    if (new Set(numbers).size !== numbers.length) return null;
    bets.push({ numbers: [...numbers], amount, label: String(b?.label || 'Bet').slice(0, 40) });
  }
  return bets;
}

// Bets are accepted through the 15s betting phase plus a short grace period for the client's post to arrive.
function bettingOpen(roundId: number, now = Date.now()): boolean {
  return roundId === Math.floor(now / LIVE_TIMING.TOTAL_CYCLE_MS) && now % LIVE_TIMING.TOTAL_CYCLE_MS < LIVE_TIMING.BETS_CLOSE_MS;
}

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (user) {
      casinoStore.touchSession(user.userId, user.userId, 'ROULETTE');
    }

    const now = Date.now();
    const roundId = Math.floor(now / LIVE_TIMING.TOTAL_CYCLE_MS);

    // Fetch REAL bets placed by players for this round. Settlement computes the outcome from the same list.
    const roomBetsFormatted = casinoStore.getRouletteRoomBets(roundId);
    const onlineInfo = casinoStore.getOnlineCount('ROULETTE');

    const state = getLiveRoundState(now, [], roomBetsFormatted, roundRandom('ROULETTE', roundId));
    // The outcome stays secret while bets are open: showing it would let a bet pick the winner.
    const outcomeFinal = !bettingOpen(roundId, now);

    return NextResponse.json({
      success: true,
      serverTime: now,
      round: {
        ...state,
        outcomeFinal,
        winningNumber: outcomeFinal ? state.winningNumber : null,
        winningPocketIndex: outcomeFinal ? state.winningPocketIndex : null,
        roomBets: roomBetsFormatted,
        activePlayersCount: onlineInfo.count,
        onlinePlayers: onlineInfo.players,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to fetch live roulette state' },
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
    const bets = parseBets(body?.bets);

    if (!roundId || !bets) {
      return NextResponse.json(
        {
          success: false,
          error: 'INVALID_BET',
          message: 'roundId and 1-100 bets are required; each bet needs a positive whole amount and a valid set of numbers.',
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
    const totalWager = bets.reduce((sum, b) => sum + b.amount, 0);

    // Deduct coins from authentic user balance in casinoStore!
    let newBalance: number;
    try {
      newBalance = await casinoStore.deductCoinsForBet(cleanUser, totalWager, 'ROULETTE', roundId);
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
      newBalance = await casinoStore.refundBet(cleanUser, totalWager, 'ROULETTE', roundId);
      return NextResponse.json(
        { success: false, error: 'BETS_CLOSED', message: 'Betting closed before the bet was placed; it was refunded.', newBalance },
        { status: 403 }
      );
    }

    casinoStore.touchSession(cleanUser, playerName || cleanUser, 'ROULETTE');

    for (const b of bets) {
      casinoStore.registerRouletteBet(roundId, {
        userId: cleanUser,
        playerName: playerName || cleanUser,
        numbers: b.numbers,
        amount: b.amount,
        label: b.label,
        placedAt: now,
      });
    }

    return NextResponse.json({
      success: true,
      message: `Accepted ${bets.length} bets totaling ${totalWager} coins for round #${roundId}`,
      newBalance,
      totalWager,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to process live bet' },
      { status: 500 }
    );
  }
}
