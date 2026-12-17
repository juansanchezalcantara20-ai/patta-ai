import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PrefsProvider } from '@/i18n';
import { Layout } from '@/components/Layout';
import LandingPage from '@/pages/LandingPage';

const OnboardingPage = lazy(() => import('@/pages/OnboardingPage'));
const ExercisesPage = lazy(() => import('@/pages/ExercisesPage'));
const ExerciseDetailPage = lazy(() => import('@/pages/ExercisesPage').then((m) => ({ default: m.ExerciseDetailPage })));
const SessionPage = lazy(() => import('@/pages/SessionPage'));
const ResultsPage = lazy(() => import('@/pages/ResultsPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const ComparePage = lazy(() => import('@/pages/ComparePage'));
const PlanPage = lazy(() => import('@/pages/PlanPage'));
const IntakePage = lazy(() => import('@/pages/IntakePage'));
const ReportPage = lazy(() => import('@/pages/ReportPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));
const SciencePage = lazy(() => import('@/pages/SciencePage'));

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <PrefsProvider>
      {/* Hash routing keeps deep links working on static hosts such as GitHub Pages. */}
      <HashRouter>
        <ScrollTop />
        <Layout>
          <Suspense fallback={<p role="status" className="text-sm text-muted">…</p>}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/exercises" element={<ExercisesPage />} />
              <Route path="/exercises/:id" element={<ExerciseDetailPage />} />
              <Route path="/session/:id" element={<SessionPage />} />
              <Route path="/results/:id" element={<ResultsPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/plan" element={<PlanPage />} />
              <Route path="/intake" element={<IntakePage />} />
              <Route path="/report/:id" element={<ReportPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/science" element={<SciencePage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </Layout>
      </HashRouter>
    </PrefsProvider>
  );
}
