import { create } from 'zustand';
import {
  BetSide,
  Card,
  DealtCardStep,
  RoundResult,
  AndarBaharConfig,
  DEFAULT_CONFIG,
} from './andarBaharEngine';
import {
  dealtCardsAt,
  getLiveAndarBaharState,
  LIVE_AB_TIMING,
  RoomAndarBaharBet,
} from './liveAndarBaharSync';
import { andarBaharAudio } from './andarBaharAudio';
import { useGameStore } from '../shared/useGameStore';

export interface RecentRoundEntry {
  card: Card;
  winningSide: BetSide;
}

export interface AndarBaharState {
  // Gameplay State
  selectedSide: BetSide | null;
  selectedChip: number; // 50, 100, 250, 500, 1000
  gameState: 'idle' | 'dealing' | 'round_settled';

  // Live Synchronized State
  isLiveMode: boolean;
  liveRoundId: number;
  livePhase: 'betting' | 'dealing' | 'settled';
  liveTimeRemaining: number;
  livePhaseProgress: number;
  activePlayersCount: number;
  roomBets: RoomAndarBaharBet[];
  andarTotalWager: number;
  baharTotalWager: number;
  leastChosenSide: BetSide;

  // Current Round Dealing Data
  openingCard: Card | null;
  dealtSteps: DealtCardStep[];
  currentStepIndex: number;
  andarCards: Card[];
  baharCards: Card[];
  roundResult: RoundResult | null;
  firstSideNotice: string | null;

  // History & Results
  recentResults: RecentRoundEntry[];
  config: AndarBaharConfig;
  skipAnimation: boolean;

  // Modals & Panels
  statsOpen: boolean;
  settingsOpen: boolean;
  predictMode: boolean;
  userPrediction: number; // 0-100%

  // Actions
  setSelectedSide: (side: BetSide | null) => void;
  setSelectedChip: (chip: number) => void;
  setSkipAnimation: (skip: boolean) => void;
  setFirstSideRule: (rule: AndarBaharConfig['firstSideRule']) => void;
  setPayoutMultiplier: (multiplier: number) => void;
  toggleStats: (open?: boolean) => void;
  toggleSettings: (open?: boolean) => void;
  setPredictMode: (enabled: boolean) => void;
  setUserPrediction: (pred: number) => void;
  setLiveMode: (live: boolean) => void;
  dealRound: () => Promise<void>;
  resetRound: () => void;
  syncLiveTick: (nowMs?: number) => void;
}

const STORAGE_KEY_RECENT_AB = 'andar_bahar_recent_cards';

// The server decides the winning side and deal from every player's bets and reveals them once betting closes.
// Until then the table shows no cards; they are dealt from the server's sequence when it arrives.
interface ServerOutcome {
  roundId: number;
  openingCard: Card;
  dealtSteps: DealtCardStep[];
  winningSide: BetSide;
  matchingCard: Card;
}
let outcomeRequest: { roundId: number; at: number } | null = null;
let serverOutcome: ServerOutcome | null = null;
// Round this client posted a bet for: its result comes from the settle reply rather than the outcome alone.
let betRoundId: number | null = null;
let clockOffsetMs = 0;

function outcomeFor(roundId: number): ServerOutcome | null {
  return serverOutcome?.roundId === roundId ? serverOutcome : null;
}

/** The round's result as dealt, before any of this player's winnings are known. */
function baseResult(o: ServerOutcome, userBetSide: BetSide | null): RoundResult {
  const { andarCards, baharCards } = dealtCardsAt(o.dealtSteps, 'settled', 1);
  return {
    openingCard: o.openingCard,
    firstSide: 'ANDAR',
    dealtCards: o.dealtSteps,
    andarCards,
    baharCards,
    winningSide: o.winningSide,
    matchingCard: o.matchingCard,
    totalCardsDealt: o.dealtSteps.length,
    userBetSide,
    betAmount: 0,
    won: false,
    payout: 0,
    netProfit: 0,
  };
}

function applyServerBalance(coins: number) {
  useGameStore.getState().resetBalance(coins);
  try {
    localStorage.setItem('playin_user_coins', String(coins));
    localStorage.setItem('playin_coins', String(coins));
    window.dispatchEvent(new Event('playin_auth_changed'));
  } catch {}
}

/** Re-reads the session user's real balance, for when a live bet or settlement did not go through. */
function syncServerBalance() {
  fetch('/api/casino/balance')
    .then((res) => res.json())
    .then((data) => {
      if (typeof data?.coins === 'number') applyServerBalance(data.coins);
    })
    .catch(() => {});
}

function getInitialRecentCards(): RecentRoundEntry[] {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(STORAGE_KEY_RECENT_AB);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
  }
  return [
    { card: { id: 'K_H', rank: 'K', suit: '♥', color: 'red' }, winningSide: 'ANDAR' },
    { card: { id: '8_S', rank: '8', suit: '♠', color: 'black' }, winningSide: 'BAHAR' },
    { card: { id: 'J_D', rank: 'J', suit: '♦', color: 'red' }, winningSide: 'ANDAR' },
    { card: { id: '4_C', rank: '4', suit: '♣', color: 'black' }, winningSide: 'BAHAR' },
    { card: { id: 'A_S', rank: 'A', suit: '♠', color: 'black' }, winningSide: 'ANDAR' },
    { card: { id: '9_H', rank: '9', suit: '♥', color: 'red' }, winningSide: 'ANDAR' },
    { card: { id: 'Q_C', rank: 'Q', suit: '♣', color: 'black' }, winningSide: 'BAHAR' },
    { card: { id: '7_D', rank: '7', suit: '♦', color: 'red' }, winningSide: 'ANDAR' },
  ];
}

export const useAndarBaharStore = create<AndarBaharState>((set, get) => {
  const initialLive = getLiveAndarBaharState(Date.now());

  /** Deals the server's sequence onto the table and, if the round already ended, records the result. */
  function applyServerOutcome(o: ServerOutcome) {
    const { liveRoundId, livePhase, livePhaseProgress, roundResult, recentResults } = get();
    if (liveRoundId !== o.roundId) return;
    const cards = dealtCardsAt(o.dealtSteps, livePhase, livePhaseProgress);
    set({ openingCard: o.openingCard, dealtSteps: o.dealtSteps, ...cards });
    if (livePhase !== 'settled') return;
    // The round ended before the outcome arrived: record it now.
    const updatedRecent = [{ card: o.matchingCard, winningSide: o.winningSide }, ...recentResults.slice(0, 14)];
    try {
      localStorage.setItem(STORAGE_KEY_RECENT_AB, JSON.stringify(updatedRecent));
    } catch {}
    set({ recentResults: updatedRecent });
    if (!roundResult && betRoundId !== o.roundId) set({ roundResult: baseResult(o, null) });
  }

  return {
    selectedSide: null,
    selectedChip: 100,
    gameState: initialLive.phase === 'dealing' ? 'dealing' : initialLive.phase === 'settled' ? 'round_settled' : 'idle',

    // Live Multiplayer Synchronous Defaults
    isLiveMode: true,
    liveRoundId: initialLive.roundId,
    livePhase: initialLive.phase,
    liveTimeRemaining: initialLive.timeRemaining,
    livePhaseProgress: initialLive.phaseProgress,
    activePlayersCount: initialLive.activePlayersCount,
    roomBets: initialLive.roomBets,
    andarTotalWager: initialLive.andarTotalWager,
    baharTotalWager: initialLive.baharTotalWager,
    leastChosenSide: initialLive.leastChosenSide,

    openingCard: null,
    dealtSteps: [],
    currentStepIndex: 0,
    andarCards: [],
    baharCards: [],
    roundResult: null,
    firstSideNotice: null,

    recentResults: getInitialRecentCards(),
    config: DEFAULT_CONFIG,
    skipAnimation: false,

    statsOpen: false,
    settingsOpen: false,
    predictMode: false,
    userPrediction: 50,

    setSelectedSide: (side: BetSide | null) => {
      const { isLiveMode, livePhase, selectedSide } = get();
      if (isLiveMode && livePhase !== 'betting') {
        andarBaharAudio.triggerHaptic([25, 25]);
        return;
      }
      andarBaharAudio.playChipClick();
      set({ selectedSide: selectedSide === side ? null : side });
    },

    setSelectedChip: (chip: number) => {
      const { isLiveMode, livePhase } = get();
      if (isLiveMode && livePhase !== 'betting') {
        andarBaharAudio.triggerHaptic([25, 25]);
        return;
      }
      andarBaharAudio.playChipClick();
      set({ selectedChip: chip });
      useGameStore.getState().setSelectedChip(chip);
    },

    setSkipAnimation: (skip: boolean) => set({ skipAnimation: skip }),
    setFirstSideRule: (rule) => set((s) => ({ config: { ...s.config, firstSideRule: rule } })),
    setPayoutMultiplier: (m) => set((s) => ({ config: { ...s.config, payoutMultiplier: m } })),
    toggleStats: (open) => set((s) => ({ statsOpen: open !== undefined ? open : !s.statsOpen })),
    toggleSettings: (open) => set((s) => ({ settingsOpen: open !== undefined ? open : !s.settingsOpen })),
    setPredictMode: (enabled) => set({ predictMode: enabled }),
    setUserPrediction: (pred) => set({ userPrediction: pred }),
    setLiveMode: (live: boolean) => set({ isLiveMode: live }),

    syncLiveTick: (nowMs: number = Date.now()) => {
      const {
        isLiveMode,
        livePhase: currentPhase,
        liveRoundId: currentRoundId,
        selectedSide,
        selectedChip,
        config,
        recentResults,
      } = get();

      if (!isLiveMode) return;

      const sharedStore = useGameStore.getState();
      const localBet = selectedSide ? { side: selectedSide, amount: selectedChip } : undefined;
      const adjustedNow = nowMs + clockOffsetMs;
      // Timing only: the outcome fields of this local state are not the server's and are not used.
      const liveState = getLiveAndarBaharState(adjustedNow, localBet);
      const outcome = outcomeFor(liveState.roundId);
      const dealt = dealtCardsAt(outcome?.dealtSteps ?? [], liveState.phase, liveState.phaseProgress);

      // Once betting has closed, fetch the outcome the server will settle on (retrying every second).
      if (
        adjustedNow % LIVE_AB_TIMING.TOTAL_CYCLE_MS >= LIVE_AB_TIMING.BETS_CLOSE_MS + 100 &&
        !outcome &&
        (outcomeRequest?.roundId !== liveState.roundId || nowMs - outcomeRequest.at > 1000) &&
        typeof window !== 'undefined'
      ) {
        outcomeRequest = { roundId: liveState.roundId, at: nowMs };
        const sentAt = Date.now();
        fetch('/api/casino/andar-bahar/live')
          .then((res) => res.json())
          .then((data) => {
            const round = data?.round;
            if (typeof data?.serverTime === 'number') {
              clockOffsetMs = Math.round(data.serverTime - (sentAt + Date.now()) / 2);
            }
            if (!round?.outcomeFinal || outcomeFor(round.roundId)) return;
            serverOutcome = {
              roundId: round.roundId,
              openingCard: round.openingCard,
              dealtSteps: round.dealtSteps,
              winningSide: round.winningSide,
              matchingCard: round.matchingCard,
            };
            applyServerOutcome(serverOutcome);
          })
          .catch(() => {});
      }

      // 1. Check for Round rollover
      if (liveState.roundId !== currentRoundId) {
        set({
          liveRoundId: liveState.roundId,
          livePhase: liveState.phase,
          liveTimeRemaining: liveState.timeRemaining,
          livePhaseProgress: liveState.phaseProgress,
          activePlayersCount: liveState.activePlayersCount,
          roomBets: liveState.roomBets,
          andarTotalWager: liveState.andarTotalWager,
          baharTotalWager: liveState.baharTotalWager,
          leastChosenSide: liveState.leastChosenSide,
          openingCard: outcome && liveState.phase !== 'betting' ? outcome.openingCard : null,
          dealtSteps: outcome?.dealtSteps ?? [],
          ...dealt,
          roundResult: null,
          firstSideNotice: null,
          selectedSide: null, // Clear choice for new round
          gameState:
            liveState.phase === 'dealing'
              ? 'dealing'
              : liveState.phase === 'settled'
              ? 'round_settled'
              : 'idle',
        });
        return;
      }

      // 2. Check for Phase transition within current round
      if (liveState.phase !== currentPhase) {
        if (liveState.phase === 'dealing') {
          // Transition: Betting (5s) -> Dealing (10s suspense)
          // Automatically deduct bet ONLY if player made an active selection
          if (selectedSide && sharedStore.balance >= selectedChip) {
            sharedStore.deductBalance(selectedChip);
          }
          andarBaharAudio.playShuffle();

          set({
            livePhase: 'dealing',
            gameState: 'dealing',
            liveTimeRemaining: liveState.timeRemaining,
            livePhaseProgress: liveState.phaseProgress,
            openingCard: outcome?.openingCard ?? null,
            dealtSteps: outcome?.dealtSteps ?? [],
            ...dealt,
            firstSideNotice: 'Andar deals first',
            roomBets: liveState.roomBets,
            andarTotalWager: liveState.andarTotalWager,
            baharTotalWager: liveState.baharTotalWager,
            leastChosenSide: liveState.leastChosenSide,
          });

          // Post live bet asynchronously to API ONLY if player made an active selection
          if (selectedSide && typeof window !== 'undefined') {
            betRoundId = liveState.roundId;
            // The player is identified by the session cookie, not the request body.
            fetch('/api/casino/andar-bahar/live', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                roundId: liveState.roundId,
                side: selectedSide,
                amount: selectedChip,
              }),
            })
              .then((res) => res.json())
              .then((data) => {
                if (data?.newBalance !== undefined) {
                  sharedStore.resetBalance(data.newBalance);
                  try {
                    localStorage.setItem('playin_user_coins', String(data.newBalance));
                    localStorage.setItem('playin_coins', String(data.newBalance));
                    window.dispatchEvent(new Event('playin_auth_changed'));
                  } catch {}
                }
              })
              .catch(() => {});
          }
          return;
        } else if (liveState.phase === 'settled') {
          // Transition: Dealing -> Settled
          // The server decides the winning side and payout from the bets it registered for every
          // player. With a bet down, the result is shown only once the server answers.
          // Null if the outcome has not arrived yet; applyServerOutcome finishes the round when it does.
          const settledRoundId = liveState.roundId;
          const result = outcome ? baseResult(outcome, selectedSide) : null;

          const updatedRecent: RecentRoundEntry[] = outcome
            ? [{ card: outcome.matchingCard, winningSide: outcome.winningSide }, ...recentResults.slice(0, 14)]
            : recentResults;
          if (outcome && typeof window !== 'undefined') {
            localStorage.setItem(STORAGE_KEY_RECENT_AB, JSON.stringify(updatedRecent));
          }

          if (selectedSide && typeof window !== 'undefined') {
            fetch('/api/casino/andar-bahar/settle', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ roundId: settledRoundId }),
            })
              .then((res) => res.json())
              .then((data) => {
                if (!data?.success) {
                  // Nothing was settled (e.g. the bet never reached the server): show no winnings and
                  // re-read the real balance.
                  syncServerBalance();
                  const known = outcomeFor(settledRoundId);
                  if (get().liveRoundId === settledRoundId && known) set({ roundResult: baseResult(known, selectedSide) });
                  andarBaharAudio.playCardFlip();
                  return;
                }
                applyServerBalance(data.newBalance);

                if (get().liveRoundId !== settledRoundId) return;
                const known = outcomeFor(settledRoundId);
                const details = data.betRecord?.details ?? {};
                const dealtResult: RoundResult = known
                  ? baseResult(known, selectedSide)
                  : {
                      openingCard: details.openingCard,
                      firstSide: 'ANDAR',
                      dealtCards: [],
                      andarCards: [],
                      baharCards: [],
                      winningSide: data.winningSide,
                      matchingCard: details.matchingCard,
                      totalCardsDealt: details.totalCardsDealt ?? 0,
                    };
                set({
                  roundResult: {
                    ...dealtResult,
                    winningSide: data.winningSide,
                    userBetSide: data.betSide ?? selectedSide,
                    betAmount: data.wager,
                    won: data.won,
                    payout: data.payout,
                    netProfit: data.payout - data.wager,
                  },
                });
                if (data.won) {
                  andarBaharAudio.playWinChime();
                } else {
                  andarBaharAudio.playCardFlip();
                }
              })
              .catch(() => syncServerBalance());
          } else {
            andarBaharAudio.playCardFlip();
          }

          set({
            livePhase: 'settled',
            gameState: 'round_settled',
            liveTimeRemaining: liveState.timeRemaining,
            livePhaseProgress: liveState.phaseProgress,
            roundResult: selectedSide ? null : result,
            recentResults: updatedRecent,
            ...dealt,
            firstSideNotice: null,
            roomBets: liveState.roomBets,
            selectedSide: null, // CLEAR CHOSEN OPTION ON SETTLEMENT!
          });
          return;
        } else if (liveState.phase === 'betting') {
          // Transition: Settled -> Betting (New round opens!)
          set({
            livePhase: 'betting',
            gameState: 'idle',
            liveTimeRemaining: liveState.timeRemaining,
            livePhaseProgress: liveState.phaseProgress,
            openingCard: null,
            andarCards: [],
            baharCards: [],
            currentStepIndex: 0,
            roundResult: null,
            firstSideNotice: null,
            roomBets: liveState.roomBets,
            andarTotalWager: liveState.andarTotalWager,
            baharTotalWager: liveState.baharTotalWager,
            leastChosenSide: liveState.leastChosenSide,
            selectedSide: null, // ENSURE CLEAN STATE FOR NEW ROUND SO USER CAN CHOOSE FRESHLY!
          });
          return;
        }
      }

      // During dealing phase, update incremental dealt cards and trigger slide audio
      if (liveState.phase === 'dealing') {
        const prevIndex = get().currentStepIndex;
        if (dealt.currentStepIndex > prevIndex) {
          andarBaharAudio.playCardSlide();
        }
      }

      // Continuous tick update within current phase
      set({
        liveTimeRemaining: liveState.timeRemaining,
        livePhaseProgress: liveState.phaseProgress,
        activePlayersCount: liveState.activePlayersCount,
        ...dealt,
        roomBets: liveState.roomBets,
        andarTotalWager: liveState.andarTotalWager,
        baharTotalWager: liveState.baharTotalWager,
        leastChosenSide: liveState.leastChosenSide,
      });
    },

    dealRound: async () => {
      // In live mode, dealing is driven synchronously by the live clock!
      const { isLiveMode } = get();
      if (isLiveMode) return;
    },

    resetRound: () => {
      set({
        gameState: 'idle',
        openingCard: null,
        dealtSteps: [],
        currentStepIndex: 0,
        andarCards: [],
        baharCards: [],
        roundResult: null,
        firstSideNotice: null,
        selectedSide: null,
      });
    },
  };
});
