import React, { useEffect } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import HomePage from './pages/HomePage';
import LiveScoresPage from './pages/LiveScoresPage';
import SchedulePage from './pages/SchedulePage';
import ResultsPage from './pages/ResultsPage';
import SeriesPage from './pages/SeriesPage';
import TeamsPage from './pages/TeamsPage';
import NewsPage from './pages/NewsPage';
import MatchDetailsPage from './pages/MatchDetailsPage';
import WelcomePage from './pages/WelcomePage';
import GameWelcomePage from './pages/GameWelcomePage';
import CasinoAdminPage from './pages/admin/CasinoAdminPage';
import CasinoPreloader from './components/betting/CasinoPreloader';
import { CasinoBettingProvider, useCasinoBetting } from './context/CasinoBettingContext';
import { BroadcastProvider } from './components/broadcast';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppContent() {
  const { isPreloaderActive, setIsPreloaderActive, completeCasinoIntro } = useCasinoBetting();
  const location = useLocation();
  const hasTriggeredOnMount = React.useRef(false);

  // Trigger preloader whenever user visits or reloads /play route
  useEffect(() => {
    if (location.pathname === '/play' && !hasTriggeredOnMount.current) {
      hasTriggeredOnMount.current = true;
      setIsPreloaderActive(true);
    }
  }, [location.pathname, setIsPreloaderActive]);

  const isBettingRoute =
    location.pathname.startsWith('/play') ||
    location.pathname === '/welcome' ||
    location.pathname === '/betting' ||
    location.pathname === '/admin';

  return (
    <div
      className={`min-h-screen ${
        isBettingRoute ? 'bg-[#0d0d0d]' : 'bg-gray-100'
      } flex flex-col font-sans text-navy-950 antialiased selection:bg-yellow-400 selection:text-black`}
    >
      <ScrollToTop />

      {/* 5-Second Casino Preloader Overlay (Triggered by BETTING button) */}
      {isPreloaderActive && (
        <CasinoPreloader onComplete={completeCasinoIntro} />
      )}

      {/* Global Navigation Header - Hidden on XY BET Play/Game Route */}
      {!isBettingRoute && <Navbar />}

      {/* Main Content Viewport */}
      <main className="flex-1 flex flex-col">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/live" element={<LiveScoresPage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/series" element={<SeriesPage />} />
          <Route path="/teams" element={<TeamsPage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/match/:matchId" element={<MatchDetailsPage />} />
          
          {/* XY BET Cricket & Casino Routes */}
          <Route path="/admin" element={<CasinoAdminPage />} />
          <Route path="/admin/casino" element={<CasinoAdminPage />} />
          <Route path="/play" element={<WelcomePage />} />
          <Route path="/play/mini-games" element={<WelcomePage />} />
          <Route path="/play/live-games" element={<WelcomePage />} />
          <Route path="/play/games" element={<WelcomePage />} />
          <Route path="/play/game/:gameId" element={<GameWelcomePage />} />
          
          {/* Aliases & Redirects */}
          <Route path="/welcome" element={<Navigate to="/play" replace />} />
          <Route path="/betting" element={<Navigate to="/play" replace />} />
          <Route path="/casino" element={<Navigate to="/play" replace />} />
          <Route path="/roulette" element={<Navigate to="/play/game/lightning-roulette" replace />} />
          <Route path="/andar-bahar" element={<Navigate to="/play/game/andar-bahar" replace />} />

          {/* Fallback */}
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>

      {/* Global Footer - Hidden on XY BET Play/Game Route */}
      {!isBettingRoute && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <BroadcastProvider>
      <CasinoBettingProvider>
        <AppContent />
      </CasinoBettingProvider>
    </BroadcastProvider>
  );
}
