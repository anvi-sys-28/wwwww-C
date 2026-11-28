import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useCricketData } from '../context/CricketDataContext';
import { api } from '../services/api';
import MatchHeader from '../components/match/MatchHeader';
import CrexLivePlayerCard from '../components/match/CrexLivePlayerCard';
import CurrentBatsmenTable from '../components/match/CurrentBatsmenTable';
import CurrentBowlerTable from '../components/match/CurrentBowlerTable';
import RecentOversBar from '../components/match/RecentOversBar';
import BallByBallCommentary from '../components/match/BallByBallCommentary';
import RightMatchSidebar from '../components/match/RightMatchSidebar';
import MatchInfoTab from '../components/match/MatchInfoTab';
import ScorecardTab from '../components/match/ScorecardTab';
import DiscussionsTab from '../components/match/DiscussionsTab';
import SeriesStatsTab from '../components/match/SeriesStatsTab';
import NewsTab from '../components/match/NewsTab';
import { RefreshCw, AlertCircle } from 'lucide-react';

export default function MatchDetailsPage() {
  const { matchId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { getMatchById, refreshMatches, subscribeToMatch, unsubscribeFromMatch, lastUpdatedMatchId } = useCricketData();

  // Active tab with URL search parameter support
  const activeTab = searchParams.get('tab') || 'live';
  const setActiveTab = (tabId) => {
    setSearchParams({ tab: tabId }, { replace: true });
  };

  const [fetchedMatch, setFetchedMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Live match from context takes precedence so Socket.IO updates reflect instantly
  const liveMatch = getMatchById ? getMatchById(matchId) : null;
  const match = liveMatch || fetchedMatch;
  const isHighlighted = lastUpdatedMatchId === matchId || (match && lastUpdatedMatchId === match.externalMatchId);

  useEffect(() => {
    if (liveMatch) {
      setFetchedMatch(liveMatch);
    }
  }, [liveMatch]);

  useEffect(() => {
    if (matchId && subscribeToMatch) {
      subscribeToMatch(matchId);
    }
    return () => {
      if (matchId && unsubscribeFromMatch) {
        unsubscribeFromMatch(matchId);
      }
    };
  }, [matchId, subscribeToMatch, unsubscribeFromMatch]);

  useEffect(() => {
    let mounted = true;
    if (!liveMatch) {
      setLoading(true);
      api.getMatchById(matchId)
        .then(res => {
          if (mounted && res?.data) {
            setFetchedMatch(res.data);
          }
        })
        .catch(err => {
          if (mounted) setError(err.message || 'Match not found');
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });
    } else {
      setLoading(false);
    }
    return () => { mounted = false; };
  }, [matchId, liveMatch]);

  if (!match) {
    if (error) {
      return (
        <div className="max-w-4xl mx-auto py-12 px-4 text-center">
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 max-w-lg mx-auto">
            <AlertCircle className="w-10 h-10 text-rose-600 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-rose-950">Match Data Unavailable</h2>
            <p className="text-xs text-rose-700 mt-2 mb-6">
              We couldn't retrieve information for match ID "{matchId}". It may not exist or the live feed is currently offline.
            </p>
            <div className="flex justify-center gap-3">
              <Link
                to="/live"
                className="px-4 py-2 bg-navy-900 text-white rounded-lg text-xs font-bold hover:bg-navy-800"
              >
                Browse Live Scores
              </Link>
              <Link
                to="/"
                className="px-4 py-2 bg-white text-navy-900 border border-navy-200 rounded-lg text-xs font-bold hover:bg-gray-50"
              >
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <RefreshCw className="w-8 h-8 text-cyan-600 animate-spin mb-3" />
        <h2 className="text-base font-bold text-navy-950">Loading Match Details...</h2>
        <p className="text-xs text-gray-500 mt-1">Connecting to live match feed for {matchId}</p>
      </div>
    );
  }

  const isLive = match?.status === 'LIVE' || match?.status === 'IN_PROGRESS';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* 1. Header with Tournament, Teams, Live Score, Ball Indicator & Tabs matching exact CREX layout */}
      <MatchHeader
        match={match}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isHighlighted={isHighlighted}
      />

      {/* 2. Main Content Grid (3-column layout on Desktop: Main 8 cols, Sidebar 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Tab Area (8 Columns) */}
        <div className="lg:col-span-8 space-y-6">
          {activeTab === 'live' && (
            <div className="space-y-6">
              {/* CREX-style Cartoon Current Batsmen & Bowlers Mimicking Widget */}
              <CrexLivePlayerCard match={match} />

              {/* Detailed Batsmen & Bowler Tables */}
              <div className="grid grid-cols-1 gap-4">
                <CurrentBatsmenTable match={match} />
                <CurrentBowlerTable match={match} />
              </div>

              {/* Recent Overs with circular ball pills */}
              <RecentOversBar match={match} />

              {/* Ball-by-ball commentary with filter */}
              <BallByBallCommentary match={match} />
            </div>
          )}

          {activeTab === 'info' && <MatchInfoTab match={match} />}
          {activeTab === 'scorecard' && <ScorecardTab match={match} />}
          {activeTab === 'discussions' && <DiscussionsTab match={match} />}
          {activeTab === 'stats' && <SeriesStatsTab match={match} />}
          {activeTab === 'news' && <NewsTab match={match} />}
        </div>

        {/* Right Match Sidebar (4 Columns) */}
        <div className="lg:col-span-4">
          <RightMatchSidebar match={match} />
        </div>
      </div>
    </div>
  );
}
