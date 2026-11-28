import { create } from 'zustand';
import {
  BetType,
  PlacedBet,
  SpinResult,
  WheelType,
  evaluateSpin,
  EUROPEAN_NUMBERS,
} from './rouletteEngine';
import {
  getLiveRoundState,
  computeRouletteOutcome,
  LIVE_TIMING,
  RoomPlayerBet,
} from './liveRouletteSync';
import { soundEffects } from './soundEffects';
import { useGameStore } from '../shared/useGameStore';

export interface RouletteStoreState {
  // Financial State
  balance: number;
  selectedChip: number; // 20, 100, 500, 2000, 10000, 50000, 100000
  bets: Record<string, PlacedBet>;
  betHistoryStack: Array<{ betId: string; chipValue: number }>;
  lastRoundBets: Record<string, PlacedBet>;

  // Game Engine & Wheel State
  spinState: 'idle' | 'spinning' | 'settled';
  winningNumber: number | null;
  isResultRevealed: boolean;
  spinResult: SpinResult | null;
  recentNumbers: number[];
  wheelType: WheelType;
  fastSpin: boolean;

  // 3D Animation targets
  targetWinningPocketIndex: number; // index in EUROPEAN_NUMBERS
  spinStartTime: number;
  spinDuration: number; // 15.0s for realistic suspense

  // Live Multiplayer Synchronized Engine
  isLiveMode: boolean;
  liveRoundId: number;
  livePhase: 'betting' | 'spinning' | 'settled';
  liveTimeRemaining: number;
  livePhaseProgress: number;
  activePlayersCount: number;
  roomBets: RoomPlayerBet[];
  numberBetCounts: Record<number, number>;
  leastChosenNumbers: number[];
  syncOffsetMs: number;

  // Audio & Settings
  isSoundMuted: boolean;
  statsOpen: boolean;
  settingsOpen: boolean;

  // Gamification & University Probability Lab
  predictMode: boolean;
  userPrediction: number; // estimated probability 0-100
  playerXp: number;
  playerLevel: number;
  spinCount: number;

  // Actions
  setSelectedChip: (chip: number) => void;
  placeBet: (id: string, type: BetType, label: string, numbers: number[]) => boolean;
  undoBet: () => void;
  clearAllBets: () => void;
  repeatBets: () => void;
  spin: () => Promise<number | null>;
  onSpinComplete: () => void;
  syncLiveTick: (nowMs?: number) => void;
  setLiveMode: (live: boolean) => void;
  toggleSound: () => void;
  toggleStats: (open?: boolean) => void;
  toggleSettings: (open?: boolean) => void;
  setWheelType: (wheelType: WheelType) => void;
  setFastSpin: (fast: boolean) => void;
  setPredictMode: (enabled: boolean) => void;
  setUserPrediction: (p: number) => void;
  setAdminTargetNumber: (num: number | 'auto') => void;
  setResultRevealed: (revealed: boolean) => void;
  addBalance: (amount: number) => void;
  resetBalance: (amount?: number) => void;
}

const STORAGE_KEY_BALANCE = 'roulette_balance';
const STORAGE_KEY_XP = 'roulette_player_xp';
const STORAGE_KEY_RECENT = 'roulette_recent_numbers';

function persistBalance(bal: number) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_BALANCE, String(bal));
    localStorage.setItem('probability_playground_balance', String(bal));
    localStorage.setItem('playin_user_coins', String(bal));
    localStorage.setItem('playin_wallet_balance', String(bal));
    localStorage.setItem('playin_coins', String(bal));
    window.dispatchEvent(new CustomEvent('playin_balance_updated', { detail: bal }));
    window.dispatchEvent(new Event('playin_auth_changed'));
  }
}

/** Re-reads the session user's real balance, for when a live bet or settlement did not go through. */
function syncServerBalance(set: (s: Partial<RouletteStoreState>) => void) {
  const userId =
    typeof window !== 'undefined'
      ? localStorage.getItem('playin_user_name') || localStorage.getItem('playin_user_id') || 'admin'
      : 'admin';
  const url = `/api/casino/balance?userId=${encodeURIComponent(userId)}`;
  fetch(url, { headers: { 'x-user-id': userId } })
    .then((res) => res.json())
    .then((data) => {
      if (typeof data?.coins === 'number') {
        persistBalance(data.coins);
        useGameStore.getState().resetBalance(data.coins);
        set({ balance: data.coins });
      }
    })
    .catch(() => {});
}

// The server decides the outcome from every player's bets and reveals it once betting closes. Until then the
// wheel spins toward a placeholder pocket and is re-aimed when the outcome arrives.
let outcomeRequest: { roundId: number; at: number } | null = null;
let serverOutcome: { roundId: number; winningNumber: number } | null = null;

function getInitialBalance(): number {
  if (typeof window !== 'undefined') {
    const userCoins =
      localStorage.getItem('playin_user_coins') ||
      localStorage.getItem('playin_wallet_balance') ||
      localStorage.getItem('playin_coins');
    if (userCoins && !isNaN(Number(userCoins))) {
      return Number(userCoins);
    }
    const saved =
      localStorage.getItem('probability_playground_balance') ||
      localStorage.getItem(STORAGE_KEY_BALANCE);
    if (saved && !isNaN(Number(saved))) {
      return Number(saved);
    }
  }
  return 10000;
}

function getInitialRecentNumbers(): number[] {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(STORAGE_KEY_RECENT);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
  }
  return [32, 15, 7, 28, 12, 4, 21, 2, 25, 17];
}

function getInitialXp(): { xp: number; level: number } {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(STORAGE_KEY_XP);
    if (saved && !isNaN(Number(saved))) {
      const xp = Number(saved);
      return { xp, level: Math.floor(xp / 100) + 1 };
    }
  }
  return { xp: 0, level: 1 };
}

export const useRouletteStore = create<RouletteStoreState>((set, get) => {
  const initXp = getInitialXp();
  const initialLive = getLiveRoundState(Date.now(), []);

  /** Aims the wheel at the server's outcome and, if the round already ended, records the result. */
  function applyServerOutcome(roundId: number, winningNumber: number) {
    const { liveRoundId, livePhase, spinResult, recentNumbers, lastRoundBets } = get();
    // Allow round tolerance of +/- 1 so slight clock/network jitter does not reject outcome
    if (Math.abs(liveRoundId - roundId) > 1) return;
    const pocketIndex = EUROPEAN_NUMBERS.indexOf(winningNumber);
    set({ winningNumber, targetWinningPocketIndex: pocketIndex >= 0 ? pocketIndex : 0 });
    if (livePhase !== 'settled') return;
    // The round ended before the outcome arrived: record it now.
    const updatedRecent = [winningNumber, ...recentNumbers.slice(0, 19)];
    if (typeof window !== 'undefined') localStorage.setItem(STORAGE_KEY_RECENT, JSON.stringify(updatedRecent));
    set({ recentNumbers: updatedRecent, isResultRevealed: true });
    if (!spinResult && Object.keys(lastRoundBets).length === 0) set({ spinResult: evaluateSpin(winningNumber, []) });
  }

  return {
    balance: getInitialBalance(),
    selectedChip: 20,
    bets: {},
    betHistoryStack: [],
    lastRoundBets: {},

    spinState: initialLive.phase === 'spinning' ? 'spinning' : initialLive.phase === 'settled' ? 'settled' : 'idle',
    winningNumber: null,
    isResultRevealed: initialLive.phase === 'settled',
    spinResult: null,
    recentNumbers: getInitialRecentNumbers(),
    wheelType: 'european',
    fastSpin: false,

    targetWinningPocketIndex: 0,
    spinStartTime: Date.now() - (initialLive.elapsedInPhase * 1000),
    spinDuration: 24.0,

    // Live Synchronized Defaults
    isLiveMode: true,
    liveRoundId: initialLive.roundId,
    livePhase: initialLive.phase,
    liveTimeRemaining: initialLive.timeRemaining,
    livePhaseProgress: initialLive.phaseProgress,
    activePlayersCount: initialLive.activePlayersCount,
    roomBets: initialLive.roomBets,
    numberBetCounts: initialLive.numberBetCounts,
    leastChosenNumbers: initialLive.leastChosenNumbers,
    syncOffsetMs: 0,

    isSoundMuted: false,
    statsOpen: false,
    settingsOpen: false,

    predictMode: false,
    userPrediction: 50,
    playerXp: initXp.xp,
    playerLevel: initXp.level,
    spinCount: 0,

    setSelectedChip: (chip: number) => {
      soundEffects.triggerHaptic(8);
      set({ selectedChip: chip });
    },

    placeBet: (id: string, type: BetType, label: string, numbers: number[]) => {
      const { balance, selectedChip, bets, betHistoryStack, spinState, isLiveMode, livePhase, liveTimeRemaining } = get();

      // In Live Mode: betting board is strictly locked after betting window!
      if (isLiveMode && livePhase !== 'betting') {
        soundEffects.triggerHaptic([25, 25]);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('casino_bet_error', {
              detail: { message: `🔒 Bets closed! Wheel in play. Next bets open in ${Math.ceil(liveTimeRemaining)}s.` },
            })
          );
        }
        return false;
      }

      if (spinState === 'spinning') {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('casino_bet_error', {
              detail: { message: '🔒 Wheel is spinning! Please wait for next round.' },
            })
          );
        }
        return false;
      }

      if (balance < selectedChip) {
        soundEffects.triggerHaptic([30, 30]);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('casino_bet_error', {
              detail: {
                message: `⚠️ Insufficient coins (₹${balance.toLocaleString()}) for ₹${selectedChip.toLocaleString()} chip. Request coins or sign in!`,
                insufficientBalance: true,
              },
            })
          );
        }
        return false;
      }

      soundEffects.playChipSound();

      // If previous round was settled, start new round cleanly
      const baseBets = spinState === 'settled' ? {} : bets;
      const baseStack = spinState === 'settled' ? [] : betHistoryStack;

      const existingBet = baseBets[id];
      const updatedChips = existingBet ? { ...existingBet.chips } : {};
      updatedChips[selectedChip] = (updatedChips[selectedChip] || 0) + 1;

      const newBet: PlacedBet = {
        id,
        type,
        label,
        numbers,
        amount: (existingBet ? existingBet.amount : 0) + selectedChip,
        chips: updatedChips,
      };

      const newBalance = balance - selectedChip;
      persistBalance(newBalance);

      set({
        spinState: 'idle',
        winningNumber: null,
        spinResult: null,
        balance: newBalance,
        bets: { ...baseBets, [id]: newBet },
        betHistoryStack: [...baseStack, { betId: id, chipValue: selectedChip }],
      });

      return true;
    },

    undoBet: () => {
      const { bets, betHistoryStack, balance, spinState, isLiveMode, livePhase } = get();
      if (isLiveMode && livePhase !== 'betting') return;
      if (spinState === 'spinning' || betHistoryStack.length === 0) return;

      const lastAction = betHistoryStack[betHistoryStack.length - 1];
      const targetBet = bets[lastAction.betId];
      if (!targetBet) return;

      soundEffects.playClearSound();

      const newBalance = balance + lastAction.chipValue;
      const updatedBets = { ...bets };

      const remainingAmount = targetBet.amount - lastAction.chipValue;
      if (remainingAmount <= 0) {
        delete updatedBets[lastAction.betId];
      } else {
        const updatedChips = { ...targetBet.chips };
        if (updatedChips[lastAction.chipValue] > 1) {
          updatedChips[lastAction.chipValue] -= 1;
        } else {
          delete updatedChips[lastAction.chipValue];
        }

        updatedBets[lastAction.betId] = {
          ...targetBet,
          amount: remainingAmount,
          chips: updatedChips,
        };
      }

      persistBalance(newBalance);

      set({
        balance: newBalance,
        bets: updatedBets,
        betHistoryStack: betHistoryStack.slice(0, -1),
      });
    },

    clearAllBets: () => {
      const { bets, balance, spinState, isLiveMode, livePhase } = get();
      if (isLiveMode && livePhase !== 'betting') return;
      if (spinState === 'spinning') return;

      if (spinState === 'settled') {
        set({
          spinState: 'idle',
          winningNumber: null,
          spinResult: null,
          bets: {},
          betHistoryStack: [],
        });
        return;
      }

      const totalBetAmount = Object.values(bets).reduce((acc, b) => acc + b.amount, 0);
      if (totalBetAmount === 0) return;

      soundEffects.playClearSound();

      const newBalance = balance + totalBetAmount;
      persistBalance(newBalance);

      set({
        balance: newBalance,
        bets: {},
        betHistoryStack: [],
      });
    },

    repeatBets: () => {
      const { lastRoundBets, balance, spinState, isLiveMode, livePhase } = get();
      if (isLiveMode && livePhase !== 'betting') return;
      if (spinState === 'spinning') return;

      const totalNeeded = Object.values(lastRoundBets).reduce((acc, b) => acc + b.amount, 0);
      if (totalNeeded === 0 || balance < totalNeeded) {
        soundEffects.triggerHaptic([30, 30]);
        return;
      }

      soundEffects.playChipSound();

      const newBalance = balance - totalNeeded;
      persistBalance(newBalance);

      const newStack: Array<{ betId: string; chipValue: number }> = [];
      Object.values(lastRoundBets).forEach((b) => {
        Object.entries(b.chips).forEach(([chipStr, count]) => {
          const chipVal = Number(chipStr);
          for (let i = 0; i < count; i++) {
            newStack.push({ betId: b.id, chipValue: chipVal });
          }
        });
      });

      set({
        spinState: 'idle',
        winningNumber: null,
        spinResult: null,
        balance: newBalance,
        bets: { ...lastRoundBets },
        betHistoryStack: newStack,
      });
    },

    syncLiveTick: (nowMs: number = Date.now()) => {
      const {
        isLiveMode,
        livePhase: currentPhase,
        liveRoundId: currentRoundId,
        bets,
        balance,
        recentNumbers,
        spinCount,
        syncOffsetMs,
      } = get();

      if (!isLiveMode) return;

      const adjustedNow = nowMs + syncOffsetMs;
      const activeBetsList = Object.values(bets);
      // Timing only: the outcome fields of this local state are not the server's and are not used.
      const liveState = getLiveRoundState(adjustedNow, activeBetsList);

      // Once betting has closed, fetch the outcome the server will settle on (retrying every second).
      const cycleOffset = adjustedNow % LIVE_TIMING.TOTAL_CYCLE_MS;
      if (
        cycleOffset >= LIVE_TIMING.BETS_CLOSE_MS + 100 &&
        serverOutcome?.roundId !== liveState.roundId &&
        (outcomeRequest?.roundId !== liveState.roundId || nowMs - outcomeRequest.at > 1000) &&
        typeof window !== 'undefined'
      ) {
        outcomeRequest = { roundId: liveState.roundId, at: nowMs };
        const sentAt = Date.now();
        fetch('/api/casino/roulette/live')
          .then((res) => res.json())
          .then((data) => {
            if (typeof data?.serverTime === 'number') {
              set({ syncOffsetMs: Math.round(data.serverTime - (sentAt + Date.now()) / 2) });
            }
            const winNum = typeof data?.winningNumber === 'number'
              ? data.winningNumber
              : (typeof data?.round?.winningNumber === 'number' ? data.round.winningNumber : null);
            const rId = data?.roundId ?? data?.round?.roundId;
            if (winNum !== null && rId !== undefined) {
              if (serverOutcome?.roundId === rId) return;
              serverOutcome = { roundId: rId, winningNumber: winNum };
              applyServerOutcome(rId, winNum);
            }
          })
          .catch(() => {});
      }

      // 1. Check for Round rollover
      if (liveState.roundId !== currentRoundId) {
        const lastBets = Object.keys(bets).length > 0 ? { ...bets } : get().lastRoundBets;
        set({
          liveRoundId: liveState.roundId,
          livePhase: liveState.phase,
          liveTimeRemaining: liveState.timeRemaining,
          livePhaseProgress: liveState.phaseProgress,
          activePlayersCount: liveState.activePlayersCount,
          roomBets: liveState.roomBets,
          numberBetCounts: liveState.numberBetCounts,
          leastChosenNumbers: liveState.leastChosenNumbers,
          bets: {},
          betHistoryStack: [],
          lastRoundBets: lastBets,
          winningNumber: null,
          isResultRevealed: false,
          spinResult: null,
          spinState: 'idle',
        });

        // Pre-fetch live outcome & admin target for this round
        if (typeof window !== 'undefined') {
          fetch('/api/casino/roulette/live')
            .then((res) => res.json())
            .then((data) => {
              if (typeof data?.winningNumber === 'number') {
                const targetNum = data.winningNumber;
                const pocketIdx = EUROPEAN_NUMBERS.indexOf(targetNum);
                serverOutcome = { roundId: liveState.roundId, winningNumber: targetNum };
                set({
                  winningNumber: targetNum,
                  targetWinningPocketIndex: pocketIdx >= 0 ? pocketIdx : 0,
                });
              }
            })
            .catch(() => {});
        }
        return;
      }

      // 2. Check for Phase transition within current round
      if (liveState.phase !== currentPhase) {
        if (liveState.phase === 'spinning') {
          // Transition: Betting -> Spinning (28.0s)
          set({
            livePhase: 'spinning',
            spinState: 'spinning',
            isResultRevealed: false,
            liveTimeRemaining: liveState.timeRemaining,
            livePhaseProgress: liveState.phaseProgress,
            spinStartTime: adjustedNow - (liveState.elapsedInPhase * 1000),
            spinDuration: 28.0,
            lastRoundBets: { ...bets },
            roomBets: liveState.roomBets,
            numberBetCounts: liveState.numberBetCounts,
            leastChosenNumbers: liveState.leastChosenNumbers,
          });

          // Fetch official server outcome & admin target override immediately
          if (typeof window !== 'undefined') {
            fetch('/api/casino/roulette/live')
              .then((res) => res.json())
              .then((data) => {
                if (typeof data?.winningNumber === 'number') {
                  const targetNum = data.winningNumber;
                  const pocketIdx = EUROPEAN_NUMBERS.indexOf(targetNum);
                  serverOutcome = { roundId: liveState.roundId, winningNumber: targetNum };
                  set({
                    winningNumber: targetNum,
                    targetWinningPocketIndex: pocketIdx >= 0 ? pocketIdx : 0,
                  });
                }
              })
              .catch(() => {});
          }

          // Post bets to live backend asynchronously
          if (activeBetsList.length > 0 && typeof window !== 'undefined') {
            const currentUserId =
              localStorage.getItem('playin_user_name') ||
              localStorage.getItem('playin_user_id') ||
              'admin';
            fetch('/api/casino/roulette/live', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'x-user-id': currentUserId },
              body: JSON.stringify({
                roundId: liveState.roundId,
                userId: currentUserId,
                bets: activeBetsList.map((b) => ({
                  numbers: b.numbers,
                  amount: b.amount,
                  label: b.label,
                })),
              }),
            })
              .then((res) => res.json())
              .then((data) => {
                if (data?.newBalance !== undefined) {
                  persistBalance(data.newBalance);
                  useGameStore.getState().resetBalance(data.newBalance);
                  set({ balance: data.newBalance });
                }
              })
              .catch(() => {});
          }
          return;
        } else if (liveState.phase === 'settled') {
          // Transition: Spinning -> Settled
          // The server decides the result from the bets it registered for every player. With bets on
          // the table, the result (and any winnings) is shown only once the server answers.
          const settledRoundId = liveState.roundId;
          // Null if the outcome has not arrived yet; applyServerOutcome finishes the round when it does.
          const winningNum = serverOutcome?.roundId === settledRoundId ? serverOutcome.winningNumber : null;
          const hasBets = activeBetsList.length > 0;
          const updatedRecent = winningNum !== null ? [winningNum, ...recentNumbers.slice(0, 19)] : recentNumbers;

          if (winningNum !== null && typeof window !== 'undefined') {
            localStorage.setItem(STORAGE_KEY_RECENT, JSON.stringify(updatedRecent));
          }

          if (hasBets && typeof window !== 'undefined') {
            const currentUserId =
              localStorage.getItem('playin_user_name') ||
              localStorage.getItem('playin_user_id') ||
              'admin';
            fetch('/api/casino/roulette/settle', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'x-user-id': currentUserId },
              body: JSON.stringify({ roundId: settledRoundId, userId: currentUserId }),
            })
              .then((res) => res.json())
              .then((data) => {
                if (!data?.success) {
                  // Nothing was settled (e.g. the bet never reached the server): show no winnings and
                  // re-read the real balance.
                  syncServerBalance(set);
                  const shown = get().winningNumber;
                  if (get().liveRoundId === settledRoundId && shown !== null) set({ spinResult: evaluateSpin(shown, []) });
                  soundEffects.playBallBounceSound(0.8);
                  return;
                }
                persistBalance(data.newBalance);
                useGameStore.getState().resetBalance(data.newBalance);
                set({ balance: data.newBalance });

                if (get().liveRoundId !== settledRoundId) return;
                const serverNumber = Number(data.winningNumber);
                const breakdown = evaluateSpin(serverNumber, activeBetsList);
                const serverResult: SpinResult = {
                  ...breakdown,
                  totalWager: data.wager,
                  totalPayout: data.payout,
                  netProfit: data.payout - data.wager,
                  winningBets: data.payout > 0 ? breakdown.winningBets : [],
                };
                if (serverOutcome?.roundId !== settledRoundId) {
                  serverOutcome = { roundId: settledRoundId, winningNumber: serverNumber };
                  applyServerOutcome(settledRoundId, serverNumber);
                }
                set({ winningNumber: serverNumber, spinResult: serverResult });
                if (data.payout > 0) {
                  soundEffects.playWinFanfare();
                } else {
                  soundEffects.playBallBounceSound(0.8);
                }
              })
              .catch(() => syncServerBalance(set));
          } else {
            soundEffects.playBallBounceSound(0.8);
          }

          set({
            livePhase: 'settled',
            spinState: 'settled',
            isResultRevealed: true,
            liveTimeRemaining: liveState.timeRemaining,
            livePhaseProgress: liveState.phaseProgress,
            spinResult: hasBets || winningNum === null ? null : evaluateSpin(winningNum, []),
            recentNumbers: updatedRecent,
            spinCount: spinCount + 1,
            roomBets: liveState.roomBets,
            lastRoundBets: { ...bets },
            bets: {},
            betHistoryStack: [],
          });
          return;
        } else if (liveState.phase === 'betting') {
          // Transition: Settled -> Betting (New 5s betting window!)
          set({
            livePhase: 'betting',
            spinState: 'idle',
            isResultRevealed: false,
            liveTimeRemaining: liveState.timeRemaining,
            livePhaseProgress: liveState.phaseProgress,
            bets: {},
            betHistoryStack: [],
            winningNumber: null,
            spinResult: null,
            roomBets: liveState.roomBets,
            numberBetCounts: liveState.numberBetCounts,
            leastChosenNumbers: liveState.leastChosenNumbers,
          });
          return;
        }
      }

      // Continuous tick update within current phase
      set({
        liveTimeRemaining: liveState.timeRemaining,
        livePhaseProgress: liveState.phaseProgress,
        activePlayersCount: liveState.activePlayersCount,
        roomBets: liveState.roomBets,
        numberBetCounts: liveState.numberBetCounts,
        leastChosenNumbers: liveState.leastChosenNumbers,
      });
    },

    setLiveMode: (live: boolean) => set({ isLiveMode: live }),

    spin: async () => {
      // In live mode, spinning is driven synchronously by the live clock!
      const { isLiveMode } = get();
      if (isLiveMode) return null;

      // Manual fallback
      const { bets, spinState, wheelType } = get();
      if (spinState === 'spinning') return null;
      const activeBetsList = Object.values(bets);
      if (activeBetsList.length === 0) return null;

      const outcome = computeRouletteOutcome(Date.now(), activeBetsList);
      const winningNumber = outcome.winningNumber;
      const pocketIndex = EUROPEAN_NUMBERS.indexOf(winningNumber);

      soundEffects.startBallSpinLoop(24.0);

      set({
        spinState: 'spinning',
        winningNumber,
        isResultRevealed: false,
        targetWinningPocketIndex: pocketIndex >= 0 ? pocketIndex : 0,
        spinStartTime: Date.now(),
        spinDuration: 24.0,
        lastRoundBets: { ...bets },
        spinResult: null,
      });

      return winningNumber;
    },

    onSpinComplete: () => {
      const { winningNumber, bets, balance, recentNumbers, spinCount, spinState, isLiveMode } = get();
      // Live rounds are settled by the live clock and the server, not when the wheel animation ends.
      if (isLiveMode) return;
      if (spinState !== 'spinning' || winningNumber === null) return;

      const activeBetsList = Object.values(bets);
      const result = evaluateSpin(winningNumber, activeBetsList);

      const newBalance = balance + result.totalPayout;
      const updatedRecent = [winningNumber, ...recentNumbers.slice(0, 19)];

      persistBalance(newBalance);
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_RECENT, JSON.stringify(updatedRecent));
      }

      if (result.totalPayout > 0) {
        soundEffects.playWinFanfare();
      } else {
        soundEffects.playBallBounceSound(0.8);
      }

      set({
        spinState: 'settled',
        isResultRevealed: true,
        spinResult: result,
        balance: newBalance,
        recentNumbers: updatedRecent,
        spinCount: spinCount + 1,
        lastRoundBets: { ...bets },
        bets: {},
        betHistoryStack: [],
      });
    },

    setResultRevealed: (revealed: boolean) => {
      set({ isResultRevealed: revealed });
    },

    toggleSound: () => {
      const next = !get().isSoundMuted;
      soundEffects.setMuted(next);
      set({ isSoundMuted: next });
    },

    toggleStats: (open?: boolean) => {
      set((state) => ({ statsOpen: open !== undefined ? open : !state.statsOpen }));
    },

    toggleSettings: (open?: boolean) => {
      set((state) => ({ settingsOpen: open !== undefined ? open : !state.settingsOpen }));
    },

    setWheelType: (wheelType: WheelType) => set({ wheelType }),
    setFastSpin: (fast: boolean) => set({ fastSpin: fast }),
    setPredictMode: (enabled: boolean) => set({ predictMode: enabled }),
    setUserPrediction: (p: number) => set({ userPrediction: p }),

    setAdminTargetNumber: (num: number | 'auto') => {
      fetch('/api/casino/admin/roulette/target', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ winningNumber: num }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (typeof data?.targetWinningNumber === 'number') {
            const curRoundId = get().liveRoundId;
            serverOutcome = { roundId: curRoundId, winningNumber: data.targetWinningNumber };
            applyServerOutcome(curRoundId, data.targetWinningNumber);
          }
        })
        .catch(() => {});
    },

    addBalance: (amount: number) => {
      const newBal = get().balance + amount;
      persistBalance(newBal);
      set({ balance: newBal });
    },

    resetBalance: (amount: number = 2500) => {
      persistBalance(amount);
      set({ balance: amount, bets: {}, betHistoryStack: [] });
    },
  };
});

if (typeof window !== 'undefined') {
  window.addEventListener('roulette_target_updated', (e: any) => {
    const num = e?.detail?.winningNumber;
    if (typeof num === 'number') {
      const pocketIdx = EUROPEAN_NUMBERS.indexOf(num);
      useRouletteStore.setState({
        winningNumber: num,
        targetWinningPocketIndex: pocketIdx >= 0 ? pocketIdx : 0,
      });
    }
  });

  window.addEventListener('user_balance_updated', (e: any) => {
    const curUser = localStorage.getItem('playin_user_name');
    if (e?.detail?.userId === curUser && typeof e?.detail?.coins === 'number') {
      useRouletteStore.setState({ balance: e.detail.coins });
      persistBalance(e.detail.coins);
    }
  });
}
