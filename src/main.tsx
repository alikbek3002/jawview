import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './styles/app.css';
import '@/i18n';
import App from '@/app/App';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';

// Test hook for Playwright (dev server only, never in production build)
if (import.meta.env.DEV) {
  (window as unknown as Record<string, unknown>).__jawview = { caseStore: useCaseStore, viewerStore: useViewerStore };
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
