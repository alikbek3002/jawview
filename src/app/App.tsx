import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { useCaseStore } from '@/stores/caseStore';
import { PageLoader } from '@/components/layout/PageLoader';

const LandingPage = lazy(() => import('@/pages/LandingPage/LandingPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage/DashboardPage'));
const WorkspacePage = lazy(() => import('@/pages/WorkspacePage/WorkspacePage'));
const CasesPage = lazy(() => import('@/pages/CasesPage/CasesPage'));
const PatientPage = lazy(() => import('@/pages/PatientPage/PatientPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage/SettingsPage'));
const XrayPage = lazy(() => import('@/pages/XrayPage/XrayPage'));

export default function App() {
  const loadDemoCase = useCaseStore((s) => s.loadDemoCase);
  const hasCase = useCaseStore((s) => s.currentCase !== null);
  useEffect(() => {
    if (!hasCase) loadDemoCase();
  }, [hasCase, loadDemoCase]);

  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/workspace" element={<WorkspacePage />} />
          <Route path="/cases" element={<CasesPage />} />
          <Route path="/patient" element={<PatientPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/xray" element={<XrayPage />} />
          <Route path="*" element={<LandingPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
