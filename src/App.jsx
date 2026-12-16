import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AppProvider } from './context/AppContext';
import { GamificationProvider } from './context/GamificationContext';
import { Layout } from './components/layout/Layout';
import { AppErrorBoundary } from './components/common/AppErrorBoundary';
import { RouteFallback } from './components/art/RouteFallback';
import { RewardToast } from './components/gamification/RewardToast';
import { Dashboard } from './pages/Dashboard';
import { QuickTest } from './pages/QuickTest';
import { LessonsPage } from './pages/LessonsPage';
import { LessonDetailPage } from './pages/LessonDetailPage';
import { StageDetailPage } from './pages/StageDetailPage';
import { KeyboardPage } from './pages/KeyboardPage';
import { SettingsPage } from './pages/SettingsPage';
import { NotFoundPage } from './pages/NotFoundPage';

import { loadResultPage } from './utils/prefetchResult';

const WeakKeysPage = lazy(() =>
  import('./pages/WeakKeysPage').then((m) => ({ default: m.WeakKeysPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const AchievementsPage = lazy(() =>
  import('./pages/AchievementsPage').then((m) => ({ default: m.AchievementsPage }))
);
const DailyMissionsPage = lazy(() =>
  import('./pages/DailyMissionsPage').then((m) => ({ default: m.DailyMissionsPage }))
);
const InventoryPage = lazy(() =>
  import('./pages/InventoryPage').then((m) => ({ default: m.InventoryPage }))
);
const GamesPage = lazy(() =>
  import('./pages/GamesPage').then((m) => ({ default: m.GamesPage }))
);
const PassagesPage = lazy(() =>
  import('./pages/PassagesPage').then((m) => ({ default: m.PassagesPage }))
);
const ProgrammerPage = lazy(() =>
  import('./pages/ProgrammerPage').then((m) => ({ default: m.ProgrammerPage }))
);
const ResultPage = lazy(loadResultPage);

export default function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <ThemeProvider>
          <AppProvider>
            <GamificationProvider>
              <Layout>
                <AppErrorBoundary>
                  <Suspense fallback={<RouteFallback />}>
                    <Routes>
                      <Route
                        path="/"
                        element={
                          <Suspense fallback={<RouteFallback section="dashboard" />}>
                            <Dashboard />
                          </Suspense>
                        }
                      />
                      <Route path="/quick-test" element={<QuickTest />} />
                      <Route
                        path="/lessons"
                        element={
                          <Suspense fallback={<RouteFallback section="lessons" />}>
                            <LessonsPage />
                          </Suspense>
                        }
                      />
                      <Route path="/lessons/:lessonId/result" element={<ResultPage routeContext="lesson" />} />
                      <Route
                        path="/lessons/:lessonId"
                        element={
                          <Suspense fallback={<RouteFallback section="lessons" />}>
                            <LessonDetailPage />
                          </Suspense>
                        }
                      />
                      <Route path="/passages" element={<PassagesPage />} />
                      <Route path="/programmer" element={<ProgrammerPage />} />
                      <Route path="/academy/:stageId/result" element={<ResultPage routeContext="stage" />} />
                      <Route
                        path="/academy/:stageId"
                        element={
                          <Suspense fallback={<RouteFallback section="lessons" />}>
                            <StageDetailPage />
                          </Suspense>
                        }
                      />
                      <Route path="/quick-test/result" element={<ResultPage routeContext="quick-test" />} />
                      <Route path="/play/result" element={<ResultPage routeContext="play" />} />
                      <Route path="/keyboard" element={<KeyboardPage />} />
                      <Route path="/weak-keys" element={<WeakKeysPage />} />
                      <Route
                        path="/analytics"
                        element={
                          <Suspense fallback={<RouteFallback section="analytics" />}>
                            <AnalyticsPage />
                          </Suspense>
                        }
                      />
                      <Route
                        path="/achievements"
                        element={
                          <Suspense fallback={<RouteFallback section="achievements" />}>
                            <AchievementsPage />
                          </Suspense>
                        }
                      />
                      <Route path="/daily-missions" element={<DailyMissionsPage />} />
                      <Route path="/inventory" element={<InventoryPage />} />
                      <Route
                        path="/games"
                        element={
                          <Suspense fallback={<RouteFallback section="games" />}>
                            <GamesPage />
                          </Suspense>
                        }
                      />
                      <Route path="/settings" element={<SettingsPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </Suspense>
                </AppErrorBoundary>
              </Layout>
              <RewardToast />
            </GamificationProvider>
          </AppProvider>
        </ThemeProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
