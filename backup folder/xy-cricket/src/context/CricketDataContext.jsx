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

  // Fetch all matches from REST
  const refreshMatches = useCallback(async () => {
    try {
      const res = await api.getMatches();
      if (res.data) {
        const normalized = res.data.map(m => ({
          ...m,
          matchId: m.externalMatchId || m.matchId || m._id,
          status: m.matchStatus || m.status || 'LIVE'
        }));
        setMatches(normalized);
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
          return [normalized, ...prev];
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

    // Match status change (e.g. INNINGS BREAK / COMPLETED)
    socket.on('match_status_update', (eventPayload) => {
      const matchId = eventPayload.matchId;
      setMatches(prev => prev.map(m => m.externalMatchId === matchId ? { ...m, matchStatus: eventPayload.data?.matchStatus } : m));
      setActiveMatch(prev => (prev?.externalMatchId === matchId ? { ...prev, matchStatus: eventPayload.data?.matchStatus } : prev));
    });

    return () => {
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
