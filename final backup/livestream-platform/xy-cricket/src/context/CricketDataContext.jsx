import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { api } from '../services/api';

const CricketDataContext = createContext(null);

export function CricketDataProvider({ children }) {
  const [matches, setMatches] = useState([]);
  const [activeMatch, setActiveMatch] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [socketInstance, setSocketInstance] = useState(null);
  const [lastUpdatedMatchId, setLastUpdatedMatchId] = useState(null);
  const [lastUpdateTime, setLastUpdateTime] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch all matches from REST (filters out COMPLETED matches for real-time live sync)
  const refreshMatches = useCallback(async () => {
    try {
      const res = await api.getMatches();
      if (res && res.data) {
        const liveMatches = res.data
          .map(m => ({
            ...m,
            matchId: m.externalMatchId || m.matchId || m._id,
            status: m.matchStatus || m.status || 'LIVE'
          }))
          .filter(m => {
            const st = (m.status || m.matchStatus || '').toUpperCase();
            return !st.includes('COMPLETED') && !st.includes('FINISHED');
          });
        setMatches(liveMatches);
      }
    } catch (err) {
      console.warn('Could not fetch matches:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Synchronous find from current matches state
  const getMatchById = useCallback((mId) => {
    if (!mId) return null;
    return matches.find(m => {
      const currentId = m.externalMatchId || m.matchId || m._id;
      if (currentId === mId) return true;
      if (typeof currentId === 'string' && (currentId.includes(mId) || mId.includes(currentId))) return true;
      return false;
    }) || null;
  }, [matches]);

  // Fetch specific match by ID
  const fetchMatchDetails = useCallback(async (matchId) => {
    try {
      const res = await api.getMatchById(matchId);
      if (res.data) {
        const m = {
          ...res.data,
          matchId: res.data.externalMatchId || res.data.matchId || res.data._id,
          status: res.data.matchStatus || res.data.status || 'LIVE'
        };
        setActiveMatch(m);
        return m;
      }
    } catch (err) {
      console.warn(`Could not fetch match ${matchId}:`, err.message);
    }
    return null;
  }, []);

  // Setup Socket.IO connection
  useEffect(() => {
    refreshMatches();

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500
    });

    setSocketInstance(socket);

    socket.on('connect', () => {
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('connect_error', () => {
      setSocketConnected(false);
    });

    // Real-time Score Update from LiveStream Browser / Backend
    socket.on('score_update', (eventPayload) => {
      const updatedMatch = eventPayload.match;
      const matchId = eventPayload.matchId;

      setLastUpdatedMatchId(matchId);
      setLastUpdateTime(new Date());
      setTimeout(() => setLastUpdatedMatchId(null), 1200);

      // 1. Update or dynamically add to matches list
      if (updatedMatch) {
        setMatches(prev => {
          const uId = updatedMatch.externalMatchId || updatedMatch.matchId || matchId;
          const status = (updatedMatch.matchStatus || updatedMatch.status || 'LIVE').toUpperCase();

          // If match finished, immediately remove from live list (zero delay)
          if (status.includes('COMPLETED') || status.includes('FINISHED')) {
            return prev.filter(m => (m.externalMatchId !== uId && m.matchId !== uId && m._id !== uId));
          }

          const normalized = {
            ...updatedMatch,
            matchId: uId,
            status: updatedMatch.matchStatus || updatedMatch.status || 'LIVE'
          };
          const index = prev.findIndex(m => (m.externalMatchId || m.matchId) === uId);
          if (index >= 0) {
            const copy = [...prev];
            copy[index] = { ...copy[index], ...normalized };
            return copy;
          }
          return [...prev, normalized];
        });
      }

      // 2. Update activeMatch if user is currently on this match page
      setActiveMatch(prev => {
        if (!prev) return prev;
        const prevId = prev.externalMatchId || prev.matchId;
        const uId = updatedMatch?.externalMatchId || updatedMatch?.matchId;
        if (prevId !== matchId && prevId !== uId) return prev;

        const merged = { ...prev };
        if (updatedMatch) {
          Object.assign(merged, updatedMatch);
        } else if (eventPayload.data) {
          merged.scores = {
            ...merged.scores,
            teamA: {
              ...merged.scores?.teamA,
              runs: eventPayload.data.runs,
              wickets: eventPayload.data.wickets,
              overs: eventPayload.data.overs,
              runRate: eventPayload.data.runRate
            }
          };
          merged.currentScore = {
            ...merged.currentScore,
            runs: eventPayload.data.runs,
            wickets: eventPayload.data.wickets,
            overs: eventPayload.data.overs,
            runRate: eventPayload.data.runRate
          };
          merged.currentOvers = eventPayload.data.overs;
          merged.matchStatus = eventPayload.data.matchStatus || merged.matchStatus;
          merged.status = eventPayload.data.matchStatus || merged.status;
          if (eventPayload.data.specialText) merged.specialText = eventPayload.data.specialText;
          if (eventPayload.data.ballEvent) merged.ballEvent = eventPayload.data.ballEvent;
          if (eventPayload.data.toss) merged.toss = eventPayload.data.toss;
          if (eventPayload.data.teamLogo) merged.teamLogo = eventPayload.data.teamLogo;
        }

        // Prepend new commentary ball event if available
        if (eventPayload.data?.recentBall) {
          const newBallEntry = {
            ballString: eventPayload.data.overs || '0.0',
            event: eventPayload.data.event || (eventPayload.data.recentBall.toUpperCase().includes('FOUR') ? '4' : eventPayload.data.recentBall.toUpperCase().includes('SIX') ? '6' : eventPayload.data.recentBall.toUpperCase().includes('WICKET') ? 'W' : '1'),
            runs: eventPayload.data.runs,
            commentary: eventPayload.data.recentBall,
            timestamp: new Date()
          };
          merged.ballByBall = [newBallEntry, ...(merged.ballByBall || [])];
          merged.recentBalls = [eventPayload.data.recentBall, ...(merged.recentBalls || [])].slice(0, 12);
        }

        return merged;
      });
    });

    // Real-time match list sync from browser discovery (maintains rock-solid fixed order)
    socket.on('matches_sync', (eventPayload) => {
      if (Array.isArray(eventPayload?.matches)) {
        const liveMatches = eventPayload.matches
          .map(m => ({
            ...m,
            matchId: m.externalMatchId || m.matchId || m._id,
            status: m.matchStatus || m.status || 'LIVE'
          }))
          .filter(m => {
            const st = (m.status || m.matchStatus || '').toUpperCase();
            return !st.includes('COMPLETED') && !st.includes('FINISHED');
          });

        setMatches(prev => {
          // Stable position preservation: keep existing matches in their exact current slots!
          const result = [];
          const seenIds = new Set();

          for (const existing of prev) {
            const pId = existing.externalMatchId || existing.matchId;
            const fresh = liveMatches.find(lm => (lm.externalMatchId || lm.matchId) === pId);
            if (fresh) {
              const existingRR = existing.currentScore?.runRate || existing.runRate;
              const newRR = fresh.currentScore?.runRate || fresh.runRate;
              const finalRR = (newRR && newRR > 0) ? newRR : (existingRR && existingRR > 0 ? existingRR : 0);

              result.push({
                ...existing,
                ...fresh,
                currentScore: {
                  ...existing.currentScore,
                  ...fresh.currentScore,
                  runRate: finalRR
                },
                runRate: finalRR,
                toss: fresh.toss || existing.toss,
                specialText: fresh.specialText || existing.specialText,
                ballEvent: fresh.ballEvent || existing.ballEvent,
                teamLogo: fresh.teamLogo || existing.teamLogo
              });
              seenIds.add(pId);
            }
          }

          // Append any newly discovered matches deterministically to the end
          const newMatches = liveMatches
            .filter(lm => !seenIds.has(lm.externalMatchId || lm.matchId))
            .sort((a, b) => {
              const idA = String(a.externalMatchId || a.matchId || a.matchName || '').toLowerCase();
              const idB = String(b.externalMatchId || b.matchId || b.matchName || '').toLowerCase();
              return idA.localeCompare(idB);
            });

          for (const nm of newMatches) {
            result.push(nm);
          }

          return result;
        });

        // Also update activeMatch if currently viewed
        setActiveMatch(prev => {
          if (!prev) return prev;
          const prevId = prev.externalMatchId || prev.matchId;
          const fresh = liveMatches.find(m => (m.externalMatchId || m.matchId) === prevId);
          if (!fresh) return prev;
          const existingRR = prev.currentScore?.runRate || prev.runRate;
          const newRR = fresh.currentScore?.runRate || fresh.runRate;
          const finalRR = (newRR && newRR > 0) ? newRR : (existingRR && existingRR > 0 ? existingRR : 0);
          return {
            ...prev,
            ...fresh,
            currentScore: {
              ...prev.currentScore,
              ...fresh.currentScore,
              runRate: finalRR
            },
            runRate: finalRR,
            toss: fresh.toss || prev.toss,
            specialText: fresh.specialText || prev.specialText,
            ballEvent: fresh.ballEvent || prev.ballEvent,
            teamLogo: fresh.teamLogo || prev.teamLogo
          };
        });
      }
    });

    // Match status change (e.g. INNINGS BREAK / COMPLETED)
    socket.on('match_status_update', (eventPayload) => {
      const matchId = eventPayload.matchId;
      const newStatus = (eventPayload.data?.matchStatus || eventPayload.status || '').toUpperCase();

      // If match finished, immediately remove from live matches list with ZERO delay
      if (newStatus.includes('COMPLETED') || newStatus.includes('FINISHED')) {
        setMatches(prev => prev.filter(m => (m.externalMatchId !== matchId && m.matchId !== matchId && m._id !== matchId)));
      } else {
        setMatches(prev => prev.map(m => (m.externalMatchId === matchId || m.matchId === matchId) ? { ...m, matchStatus: newStatus, status: newStatus } : m));
      }

      setActiveMatch(prev => (prev?.externalMatchId === matchId ? { ...prev, matchStatus: newStatus, status: newStatus } : prev));
    });

    // Real-time Coin Allotment & User Balance Updates
    socket.on('user_balance_updated', (payload) => {
      if (!payload || !payload.userId) return;
      const currentLoggedUser = typeof window !== 'undefined' ? (localStorage.getItem('playin_user_name') || localStorage.getItem('playin_user_id')) : null;
      if (((!currentLoggedUser && payload.userId === 'admin') || currentLoggedUser === payload.userId) && typeof payload.coins === 'number') {
        localStorage.setItem('playin_user_coins', String(payload.coins));
        localStorage.setItem('playin_wallet_balance', String(payload.coins));
        localStorage.setItem('roulette_balance', String(payload.coins));
        localStorage.setItem('probability_playground_balance', String(payload.coins));
        window.dispatchEvent(new CustomEvent('playin_balance_updated', { detail: payload.coins }));
        window.dispatchEvent(new Event('playin_auth_changed'));
      }
      window.dispatchEvent(new CustomEvent('admin_user_balance_updated', { detail: payload }));
    });

    socket.on('coins_allotted', (payload) => {
      if (!payload || !payload.userId) return;
      const currentLoggedUser = typeof window !== 'undefined' ? (localStorage.getItem('playin_user_name') || localStorage.getItem('playin_user_id')) : null;
      if (((!currentLoggedUser && payload.userId === 'admin') || currentLoggedUser === payload.userId) && typeof payload.coins === 'number') {
        localStorage.setItem('playin_user_coins', String(payload.coins));
        localStorage.setItem('playin_wallet_balance', String(payload.coins));
        localStorage.setItem('roulette_balance', String(payload.coins));
        localStorage.setItem('probability_playground_balance', String(payload.coins));
        window.dispatchEvent(new CustomEvent('playin_balance_updated', { detail: payload.coins }));
        window.dispatchEvent(new Event('playin_auth_changed'));
      }
      window.dispatchEvent(new CustomEvent('admin_coins_allotted', { detail: payload }));
    });

    socket.on('user_registered', (payload) => {
      window.dispatchEvent(new CustomEvent('admin_user_registered', { detail: payload }));
    });

    socket.on('roulette_target_updated', (payload) => {
      window.dispatchEvent(new CustomEvent('roulette_target_updated', { detail: payload }));
    });

    // High-frequency polling safeguard (refreshes every 3.5s so changes are detected immediately)
    const pollInterval = setInterval(() => {
      refreshMatches();
    }, 3500);

    return () => {
      clearInterval(pollInterval);
      socket.disconnect();
    };
  }, [refreshMatches]);

  // Join match specific room
  const subscribeToMatch = useCallback((matchId) => {
    if (socketInstance && matchId) {
      socketInstance.emit('join_match', matchId);
    }
  }, [socketInstance]);

  const unsubscribeFromMatch = useCallback((matchId) => {
    if (socketInstance && matchId) {
      socketInstance.emit('leave_match', matchId);
    }
  }, [socketInstance]);

  return (
    <CricketDataContext.Provider
      value={{
        matches,
        activeMatch,
        setActiveMatch,
        getMatchById,
        fetchMatchDetails,
        refreshMatches,
        subscribeToMatch,
        unsubscribeFromMatch,
        socketConnected,
        isConnected: socketConnected,
        lastUpdatedMatchId,
        lastUpdateTime,
        loading
      }}
    >
      {children}
    </CricketDataContext.Provider>
  );
}

export function useCricketData() {
  const context = useContext(CricketDataContext);
  if (!context) {
    throw new Error('useCricketData must be used within CricketDataProvider');
  }
  return context;
}
