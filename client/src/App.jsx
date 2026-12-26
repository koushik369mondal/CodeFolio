import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import SmoothScrollProvider from './components/common/SmoothScroll';
import AppShell from './components/layout/AppShell';
import PrivateRoute from './components/PrivateRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';

// Route-level code splitting with lazy loading
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const CompilerPage = lazy(() => import('./pages/CompilerPage'));
const ProblemsPage = lazy(() => import('./pages/ProblemsPage'));
const ProblemDetailPage = lazy(() => import('./pages/ProblemDetailPage'));
const SheetsPage = lazy(() => import('./pages/SheetsPage'));
const PatternsPage = lazy(() => import('./pages/PatternsPage'));
const PatternDetailPage = lazy(() => import('./pages/PatternDetailPage'));
const DailyTrackerPage = lazy(() => import('./pages/DailyTrackerPage'));
const DailyPracticePage = lazy(() => import('./pages/DailyPracticePage'));
const RevisionPage = lazy(() => import('./pages/RevisionPage'));
const SkillsPage = lazy(() => import('./pages/SkillsPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const PlatformsPage = lazy(() => import('./pages/PlatformsPage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

import ErrorBoundary from './components/ErrorBoundary';

// Sleek workspace route loading skeleton
const RouteLoader = () => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center animate-fade-up">
    <div className="w-10 h-10 rounded-xl bg-surface border border-line flex items-center justify-center mb-3">
      <span className="w-4 h-4 border-2 border-line border-t-accent rounded-full animate-spin" />
    </div>
    <span className="text-xs text-muted uppercase tracking-wider font-medium">
      Loading workspace…
    </span>
  </div>
);

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <SmoothScrollProvider>
              <AppShell>
                <Suspense fallback={<RouteLoader />}>
                <Routes>
                  <Route path="/" element={<Navigate to="/overview" replace />} />
                  <Route path="/index.html" element={<Navigate to="/" replace />} />

                  {/* Public only (redirect to overview if logged in) */}
                  <Route element={<PublicOnlyRoute />}>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/signup" element={<SignupPage />} />
                    <Route path="/register" element={<Navigate to="/signup" replace />} />
                  </Route>

                  {/* Protected routes */}
                  <Route element={<PrivateRoute />}>
                    {/* Primary Tab Routes */}
                    <Route path="/overview" element={<DashboardPage />} />
                    <Route path="/compiler" element={<CompilerPage />} />
                    <Route path="/compiler/:id" element={<CompilerPage />} />
                    <Route path="/problems" element={<ProblemsPage />} />
                    <Route path="/problems/:id" element={<ProblemDetailPage />} />
                    <Route path="/sheets" element={<SheetsPage />} />
                    <Route path="/sheets/dsa-pattern-sheet" element={<PatternsPage />} />
                    <Route path="/sheets/:slug" element={<Navigate to="/sheets" replace />} />
                    <Route path="/patterns" element={<PatternsPage />} />
                    <Route path="/patterns/:slug" element={<PatternDetailPage />} />
                    <Route path="/daily-practice" element={<DailyPracticePage />} />
                    <Route path="/tracker" element={<DailyTrackerPage />} />
                    <Route path="/practice" element={<ProblemsPage />} />
                    <Route path="/practice/:id" element={<ProblemDetailPage />} />
                    <Route path="/review" element={<RevisionPage />} />
                    <Route path="/skills" element={<SkillsPage />} />
                    <Route path="/analytics" element={<AnalyticsPage />} />
                    <Route path="/leaderboard" element={<LeaderboardPage />} />
                    <Route path="/platforms" element={<PlatformsPage />} />
                    <Route path="/settings" element={<ProfilePage defaultTab="settings" />} />
                    <Route path="/profile" element={<ProfilePage />} />

                    {/* Backward-Compatible Route Fallbacks */}
                    <Route path="/dashboard" element={<Navigate to="/overview" replace />} />
                    <Route path="/revision" element={<Navigate to="/review" replace />} />
                  </Route>

                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </AppShell>
          </SmoothScrollProvider>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  </ErrorBoundary>
);
}

export default App;
