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

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans text-navy-950 antialiased selection:bg-cyan-500 selection:text-navy-950">
      <ScrollToTop />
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
          {/* Fallback */}
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>

      {/* Global Footer */}
      <Footer />
    </div>
  );
}
