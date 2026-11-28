import { NextRequest, NextResponse } from 'next/server';
import { casinoStore } from '@/lib/casino/casinoStore';
import { requireAdmin } from '@/lib/auth/session';
import { getLiveRoundState, LIVE_TIMING } from '@/lib/roulette/liveRouletteSync';
import { getLiveAndarBaharState } from '@/lib/andar-bahar/liveAndarBaharSync';
import { roundRandom } from '@/lib/casino/roundRandom';

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdmin(req);
    if (admin instanceof NextResponse) return admin;

    const now = Date.now();

    // 1. Live Roulette State
    const rouletteRoundId = Math.floor(now / LIVE_TIMING.TOTAL_CYCLE_MS);
    const rouletteBets = casinoStore.getRouletteBetsForRound(rouletteRoundId);
    const rouletteOnline = casinoStore.getOnlineCount('ROULETTE');
    // Same inputs as settlement, so the target shown here is the outcome players are paid on.
    const rouletteState = getLiveRoundState(now, [], casinoStore.getRouletteRoomBets(rouletteRoundId), roundRandom('ROULETTE', rouletteRoundId));
    const rouletteStats = await casinoStore.getGameStats('ROULETTE');

    const totalRouletteWager = rouletteBets.reduce((acc, b) => acc + b.amount, 0);

    // Outcomes are a fair draw from a secret per-round seed; bets do not affect them.
    const targetCount = rouletteState.numberBetCounts[rouletteState.winningNumber] || 0;
    const rouletteTargetExplanation =
      `Ball will land on #${rouletteState.winningNumber} (fair random draw; ${targetCount} of ` +
      `${rouletteBets.length} bets in round #${rouletteRoundId} cover it).`;

    // 2. Live Andar Bahar State
    const abRoundId = Math.floor(now / 20000);
    const abBets = casinoStore.getAndarBaharBetsForRound(abRoundId);
    const abOnline = casinoStore.getOnlineCount('ANDAR_BAHAR');
    const abState = getLiveAndarBaharState(now, undefined, casinoStore.getAndarBaharRoomBets(abRoundId), roundRandom('ANDAR_BAHAR', abRoundId));
    const abStats = await casinoStore.getGameStats('ANDAR_BAHAR');

    let andarWager = 0;
    let baharWager = 0;
    for (const b of abBets) {
      if (b.side === 'ANDAR') andarWager += b.amount;
      if (b.side === 'BAHAR') baharWager += b.amount;
    }

    const abTargetExplanation =
      `Matching card will hit on ${abState.winningSide} (fair random draw; ANDAR ${andarWager} coins, ` +
      `BAHAR ${baharWager} coins in round #${abRoundId}).`;

    return NextResponse.json({
      success: true,
      serverTime: now,
      roulette: {
        roundId: rouletteRoundId,
        phase: rouletteState.phase,
        timeRemaining: rouletteState.timeRemaining,
        onlineCount: rouletteOnline.count,
        onlinePlayers: rouletteOnline.players,
        currentRoundBets: rouletteBets,
        totalCurrentWager: totalRouletteWager,
        targetWinningNumber: rouletteState.winningNumber,
        leastChosenNumbers: rouletteState.leastChosenNumbers,
        explanation: rouletteTargetExplanation,
        stats: rouletteStats,
      },
      andarBahar: {
        roundId: abRoundId,
        phase: abState.phase,
        timeRemaining: abState.timeRemaining,
        onlineCount: abOnline.count,
        onlinePlayers: abOnline.players,
        currentRoundBets: abBets,
        andarTotalWager: andarWager,
        baharTotalWager: baharWager,
        targetWinningSide: abState.winningSide,
        explanation: abTargetExplanation,
        stats: abStats,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Error fetching live games data' },
      { status: 500 }
    );
  }
}
