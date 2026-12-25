import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import ErrorBoundary from './components/ui/ErrorBoundary';
import AppShell from './components/layout/AppShell';
import { PageSkeleton } from './components/ui/Primitives';

// Route-based code splitting (Phase 15)
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ExploreMap = lazy(() => import('./pages/ExploreMap'));
const CarbonCalculator = lazy(() => import('./pages/CarbonCalculator'));
const WhatIfSimulator = lazy(() => import('./pages/WhatIfSimulator'));
const AIAdvisor = lazy(() => import('./pages/AIAdvisor'));
const GoalsAndBudgets = lazy(() => import('./pages/GoalsAndBudgets'));
const GreenChallenges = lazy(() => import('./pages/GreenChallenges'));
const History = lazy(() => import('./pages/History'));
const Reports = lazy(() => import('./pages/Reports'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Settings = lazy(() => import('./pages/Settings'));
const RoutePlanner = lazy(() => import('./pages/RoutePlanner'));
const RoutineChatbot = lazy(() => import('./pages/RoutineChatbot'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <ErrorBoundary>
            <BrowserRouter>
              <AppShell>
                <Suspense fallback={<PageSkeleton />}>
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/map" element={<ExploreMap />} />
                    <Route path="/routes" element={<RoutePlanner />} />
                    <Route path="/calculator" element={<CarbonCalculator />} />
                    <Route path="/log-activity" element={<CarbonCalculator />} />
                    <Route path="/simulator" element={<WhatIfSimulator />} />
                    <Route path="/advisor" element={<AIAdvisor />} />
                    <Route path="/chat" element={<RoutineChatbot />} />
                    <Route path="/goals" element={<GoalsAndBudgets />} />
                    <Route path="/challenges" element={<GreenChallenges />} />
                    <Route path="/history" element={<History />} />
                    <Route path="/reports" element={<Reports />} />
                    <Route path="/notifications" element={<Notifications />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </AppShell>
            </BrowserRouter>
          </ErrorBoundary>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
