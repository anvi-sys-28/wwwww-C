import { prisma } from '../db.js';
import { RedisKeys } from '../redis.js';
import { publish } from '../realtime/pubsub.js';
import { clearLiability } from './oddsEngine.js';

export type SettlementResult =
  | { kind: 'SETTLE'; winningOutcome: string; note: string }
  | { kind: 'VOID'; note: string };

export interface SettlementSummary {
  marketId: string;
  matchId: string;
  status: 'SETTLED' | 'VOID';
  winningOutcome: string | null;
  betsSettled: number;
  totalPaidOut: number;
  affectedUserIds: string[];
}

/**
 * Settle (or void) a market and every PENDING bet on it in one transaction.
 *
 * Idempotent: the market row is locked FOR UPDATE and re-checked, so a second
 * call (worker retry, admin double-click, two instances) is a no-op. Bet
 * placement takes the same lock, so no bet can slip in mid-settlement.
 */
export async function settleMarket(marketId: string, result: SettlementResult): Promise<SettlementSummary | null> {
  const summary = await prisma.$transaction(
    async (tx) => {
      const locked = await tx.$queryRaw<Array<{ status: string }>>`
        SELECT status FROM "CricketMarket" WHERE id = ${marketId} FOR UPDATE`;
      if (locked.length === 0 || locked[0].status === 'SETTLED' || locked[0].status === 'VOID') return null;

      const market = await tx.cricketMarket.findUniqueOrThrow({ where: { id: marketId }, include: { odds: true } });
      const isVoid = result.kind === 'VOID';
      const winningOutcome = result.kind === 'SETTLE' ? result.winningOutcome : null;
      if (winningOutcome && !market.odds.some((o) => o.outcome === winningOutcome)) {
        throw new Error(`Outcome "${winningOutcome}" does not exist on market ${market.marketKey}`);
      }

      await tx.cricketMarket.update({
        where: { id: marketId },
        data: {
          status: isVoid ? 'VOID' : 'SETTLED',
          suspendReason: null,
          winningOutcome,
          resultNote: result.note,
          settledAt: new Date(),
        },
      });
      await tx.cricketOdds.updateMany({ where: { marketId }, data: { suspended: true } });

      const bets = await tx.cricketBet.findMany({
        where: { marketId, status: 'PENDING' },
        include: { casinoUser: { select: { userId: true } } },
        orderBy: { createdAt: 'asc' },
      });

      let totalPaidOut = 0;
      const affected = new Set<string>();
      for (const bet of bets) {
        affected.add(bet.casinoUser.userId);
        const won = !isVoid && bet.outcome === winningOutcome;
        const payout = isVoid ? bet.stake : won ? bet.potentialPayout : 0;

        await tx.cricketBet.update({
          where: { id: bet.id },
          data: { status: isVoid ? 'VOID' : won ? 'WON' : 'LOST', actualPayout: payout, settledAt: new Date() },
        });
        if (payout <= 0) continue;

        totalPaidOut += payout;
        const user = await tx.casinoUser.update({
          where: { id: bet.casinoUserId },
          data: { coins: { increment: payout } },
          select: { coins: true },
        });
        await tx.coinTransaction.create({
          data: {
            casinoUserId: bet.casinoUserId,
            amount: payout,
            balanceAfter: user.coins,
            type: isVoid ? 'CRICKET_BET_REFUND' : 'CRICKET_BET_WON',
            note: isVoid
              ? `Refund: ${market.name} voided (${result.note})`
              : `Won ${payout} coins on ${market.name}: ${bet.outcomeLabel} @ ${bet.decimalOdds}`,
          },
        });
      }

      return {
        marketId,
        matchId: market.matchId,
        status: (isVoid ? 'VOID' : 'SETTLED') as SettlementSummary['status'],
        winningOutcome,
        betsSettled: bets.length,
        totalPaidOut,
        affectedUserIds: Array.from(affected),
      };
    },
    { timeout: 60_000, maxWait: 10_000 }
  );

  if (summary) {
    await clearLiability(marketId);
    // Public channel: never broadcast who was affected — clients refetch their own bets.
    await publish(RedisKeys.cricketOddsChannel(summary.matchId), {
      type: 'settlement',
      marketId: summary.marketId,
      matchId: summary.matchId,
      status: summary.status,
      winningOutcome: summary.winningOutcome,
    });
    console.log(
      `💰 [Settlement] ${summary.status} market ${marketId} → ${summary.winningOutcome ?? 'void'}: ${summary.betsSettled} bets, ${summary.totalPaidOut} coins paid`
    );
  }
  return summary;
}
