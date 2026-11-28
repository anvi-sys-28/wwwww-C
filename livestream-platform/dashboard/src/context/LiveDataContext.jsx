import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { api } from '../services/api';

const LiveDataContext = createContext(null);

export function LiveDataProvider({ children }) {
  const [socketStatus, setSocketStatus] = useState('connecting');
  const [socketId, setSocketId] = useState(null);
  const [overview, setOverview] = useState({
    connectedSourcesCount: 0,
    activeMonitoringSessionsCount: 0,
    activeMatchesCount: 0,
    totalEventsReceived: 0,
    totalDuplicatesSkipped: 0,
    totalErrors: 0,
    latestUpdateTimestamp: null,
    uptimeSeconds: 0
  });

  const [matches, setMatches] = useState([]);
  const [sources, setSources] = useState([]);
  const [events, setEvents] = useState([]);
  const [lastUpdatedMatchId, setLastUpdatedMatchId] = useState(null);

  // Initial REST fetch to bootstrap data
  const refreshAllData = useCallback(async () => {
    try {
      const [matchesRes, sourcesRes, statusRes, eventsRes] = await Promise.allSettled([
        api.getMatches(),
        api.getSources(),
        api.getMonitoringStatus(),
        api.getEvents({ limit: 40 })
      ]);

      if (matchesRes.status === 'fulfilled' && matchesRes.value.data) {
        setMatches(matchesRes.value.data);
      }
      if (sourcesRes.status === 'fulfilled' && sourcesRes.value.data) {
        setSources(sourcesRes.value.data);
      }
      if (statusRes.status === 'fulfilled' && statusRes.value.data) {
        setOverview(prev => ({ ...prev, ...statusRes.value.data.overview }));
      }
      if (eventsRes.status === 'fulfilled' && eventsRes.value.data) {
        setEvents(eventsRes.value.data);
      }
    } catch (err) {
      console.warn('Initial data fetch warning:', err.message);
    }
  }, []);

  useEffect(() => {
    refreshAllData();

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000
    });

    socket.on('connect', () => {
      setSocketStatus('connected');
      setSocketId(socket.id);
    });

    socket.on('disconnect', (reason) => {
      setSocketStatus('disconnected');
    });

    socket.on('connect_error', () => {
      setSocketStatus('error');
    });

    // Handshake initial state snapshot
    socket.on('initial_state', (data) => {
      if (data.overview) setOverview(data.overview);
      if (data.matches && data.matches.length > 0) setMatches(data.matches);
      if (data.recentEvents && data.recentEvents.length > 0) setEvents(data.recentEvents);
      if (data.connectedSources) {
        setSources(prev => {
          // Merge with existing
          return prev.map(s => {
            const found = data.connectedSources.find(c => c.sourceId === s._id || c.sourceId === s.name);
            return found ? { ...s, liveStatus: found.status } : s;
          });
        });
      }
    });

    // Real-time Score Update
    socket.on('score_update', (eventPayload) => {
      // 1. Prepend to events list
      setEvents(prev => [eventPayload, ...prev.slice(0, 99)]);

      // 2. Update match in matches list
      if (eventPayload.match) {
        setMatches(prev => {
          const index = prev.findIndex(m => m.externalMatchId === eventPayload.match.externalMatchId);
          if (index >= 0) {
            const updated = [...prev];
            updated[index] = eventPayload.match;
            return updated;
          } else {
            return [eventPayload.match, ...prev];
          }
        });
      }

      // 3. Trigger pulse highlight animation
      setLastUpdatedMatchId(eventPayload.matchId);
      setTimeout(() => setLastUpdatedMatchId(null), 1200);

      // 4. Update Overview counters
      setOverview(prev => ({
        ...prev,
        totalEventsReceived: prev.totalEventsReceived + 1,
        latestUpdateTimestamp: eventPayload.timestamp
      }));
    });

    // Real-time Match Status Update
    socket.on('match_status_update', (eventPayload) => {
      setEvents(prev => [eventPayload, ...prev.slice(0, 99)]);
      if (eventPayload.match) {
        setMatches(prev => {
          const index = prev.findIndex(m => m.externalMatchId === eventPayload.match.externalMatchId);
          if (index >= 0) {
            const updated = [...prev];
            updated[index] = eventPayload.match;
            return updated;
          }
          return [eventPayload.match, ...prev];
        });
      }
    });

    // Source Connected / Disconnected
    socket.on('source_connected', (data) => {
      setOverview(prev => ({
        ...prev,
        connectedSourcesCount: prev.connectedSourcesCount + 1
      }));
      setSources(prev => prev.map(s => (s.name === data.sourceId || s._id === data.sourceId) ? { ...s, liveStatus: 'connected' } : s));
    });

    socket.on('source_disconnected', (data) => {
      setOverview(prev => ({
        ...prev,
        connectedSourcesCount: Math.max(0, prev.connectedSourcesCount - 1)
      }));
      setSources(prev => prev.map(s => (s.name === data.sourceId || s._id === data.sourceId) ? { ...s, liveStatus: 'disconnected' } : s));
    });

    // Monitoring started / stopped
    socket.on('monitoring_started', () => {
      setOverview(prev => ({
        ...prev,
        activeMonitoringSessionsCount: prev.activeMonitoringSessionsCount + 1
      }));
    });

    socket.on('monitoring_stopped', () => {
      setOverview(prev => ({
        ...prev,
        activeMonitoringSessionsCount: Math.max(0, prev.activeMonitoringSessionsCount - 1)
      }));
    });

    return () => {
      socket.disconnect();
    };
  }, [refreshAllData]);

  return (
    <LiveDataContext.Provider
      value={{
        socketStatus,
        socketId,
        overview,
        matches,
        sources,
        events,
        lastUpdatedMatchId,
        refreshAllData,
        setSources
      }}
    >
      {children}
    </LiveDataContext.Provider>
  );
}

export function useLiveData() {
  const context = useContext(LiveDataContext);
  if (!context) {
    throw new Error('useLiveData must be used within a LiveDataProvider');
  }
  return context;
}
