import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LiveDataProvider } from './context/LiveDataContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { Overview } from './pages/Overview';
import { LiveMatches } from './pages/LiveMatches';
import { LiveConsole } from './pages/LiveConsole';
import { SourceManagement } from './pages/SourceManagement';
import { MonitoringConfig } from './pages/MonitoringConfig';
import { Settings } from './pages/Settings';

export default function App() {
  return (
    <LiveDataProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardLayout />}>
            <Route index element={<Overview />} />
            <Route path="matches" element={<LiveMatches />} />
            <Route path="console" element={<LiveConsole />} />
            <Route path="sources" element={<SourceManagement />} />
            <Route path="config" element={<MonitoringConfig />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </LiveDataProvider>
  );
}
