import React, { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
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
import CasinoPreloader from './components/betting/CasinoPreloader';
import { CasinoBettingProvider, useCasinoBetting } from './context/CasinoBettingContext';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppContent() {
  const { isPreloaderActive, completeCasinoIntro } = useCasinoBetting();

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans text-navy-950 antialiased selection:bg-cyan-500 selection:text-navy-950">
      <ScrollToTop />

      {/* 5-Second Casino Preloader Overlay (Triggered by BETTING button) */}
      {isPreloaderActive && (
        <CasinoPreloader onComplete={completeCasinoIntro} />
      )}

      {/* Global Navigation Header */}
      <Navbar />

      {/* Main Content Viewport */}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/live" element={<LiveScoresPage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/series" element={<SeriesPage />} />
          <Route path="/teams" element={<TeamsPage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/match/:matchId" element={<MatchDetailsPage />} />
          
          {/* New Casino & Betting Welcome Page (Phase 2 Stage 1) */}
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/betting" element={<WelcomePage />} />

          {/* Fallback */}
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>

      {/* Global Footer */}
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <CasinoBettingProvider>
      <AppContent />
    </CasinoBettingProvider>
  );
}
