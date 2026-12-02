import { Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { isDesktop } from '@/services/desktop';
import { useCaseStore } from '@/stores/caseStore';
import { PageLoader } from '@/components/layout/PageLoader';
import { LazyPages, prefetchRoutesWhenIdle } from './routes';

const {
  Landing: LandingPage,
  Dashboard: DashboardPage,
  Workspace: WorkspacePage,
  Cases: CasesPage,
  Patient: PatientPage,
  Settings: SettingsPage,
  Xray: XrayPage,
} = LazyPages;

export default function App() {
  const loadDemoCase = useCaseStore((s) => s.loadDemoCase);
  const hasCase = useCaseStore((s) => s.currentCase !== null);
  useEffect(() => {
    if (!hasCase) loadDemoCase();
  }, [hasCase, loadDemoCase]);
  useEffect(() => prefetchRoutesWhenIdle(), []);

  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* В десктоп-приложении стартовый экран — панель; презентационная страница доступна как /about */}
          <Route path="/" element={isDesktop ? <Navigate to="/dashboard" replace /> : <LandingPage />} />
          <Route path="/about" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/workspace" element={<WorkspacePage />} />
          <Route path="/cases" element={<CasesPage />} />
          <Route path="/patient" element={<PatientPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/xray" element={<XrayPage />} />
          <Route path="*" element={isDesktop ? <Navigate to="/dashboard" replace /> : <LandingPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
