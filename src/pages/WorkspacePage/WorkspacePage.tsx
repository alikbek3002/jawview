import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/components/ui/Logo';
import { Disclaimer } from '@/components/ui/Disclaimer';
import { DEMO_CASES } from '@/data/demoCases';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { useUiStore } from '@/stores/uiStore';
import { TopBar } from '@/features/workspace/TopBar';
import { Viewport } from '@/features/workspace/Viewport';
import { RightSidebar } from '@/features/workspace/RightSidebar';
import { StatusBar } from '@/features/workspace/StatusBar';
import { useWorkspaceShortcuts } from '@/features/workspace/useWorkspaceShortcuts';
import { ImportCenter } from '@/features/import-center/ImportCenter';

/** Phones get a pointer to Patient Mode instead of a cramped pro UI. */
function PhoneNotice() {
  const { t } = useTranslation();
  return (
    <div className="flex h-full flex-col bg-bg px-4 py-4 sm:hidden" data-testid="workspace-phone">
      <Logo to="/dashboard" />
      <div className="flex flex-1 flex-col justify-center gap-3">
        <h1 className="text-[20px] font-semibold text-fg">{t('workspace.mobile.title')}</h1>
        <p className="text-[15px] leading-relaxed text-fg-2">{t('workspace.mobile.body')}</p>
        <Link to="/patient" className="btn btn-primary btn-lg mt-3">
          {t('workspace.mobile.cta')}
        </Link>
      </div>
      <Disclaimer />
    </div>
  );
}

/** Presentation mode: one line telling how to leave and how to step through the changes. */
function PresentHint() {
  const { t } = useTranslation();
  const isXray = useCaseStore((s) => s.currentCase?.sourceType === 'xray-estimate');
  return (
    <div className="pointer-events-none absolute top-3 right-3 z-20 flex items-center gap-3">
      <span className="rounded-md border border-line bg-panel px-3 py-1.5 text-[13px] text-fg-2">
        {isXray ? t('workspace.present.keysXray') : t('workspace.present.keys')}
      </span>
      <button
        type="button"
        data-testid="present-exit"
        onClick={() => useViewerStore.getState().setPresenting(false)}
        className="btn pointer-events-auto"
      >
        {t('workspace.present.exit')}
      </button>
    </div>
  );
}

export default function WorkspacePage() {
  const [params] = useSearchParams();
  const rootRef = useRef<HTMLDivElement>(null);
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const presenting = useViewerStore((s) => s.presenting);
  useWorkspaceShortcuts();

  // ?case=JV-DEMO-00X, ?import=1
  const caseParam = params.get('case');
  const importParam = params.get('import');
  useEffect(() => {
    if (caseParam && DEMO_CASES.some((d) => d.id === caseParam)) {
      const cur = useCaseStore.getState().currentCase;
      if (cur?.id !== caseParam) useCaseStore.getState().loadDemoCase(caseParam);
    }
  }, [caseParam]);
  useEffect(() => {
    if (importParam === '1') useUiStore.getState().setImportOpen(true);
  }, [importParam]);

  // An estimate opens "X-ray and 3D" with its image; other cases have no X-ray views
  const sourceType = useCaseStore((s) => s.currentCase?.sourceType);
  useEffect(() => {
    const vs = useViewerStore.getState();
    if (sourceType === 'xray-estimate') vs.setLayout('split');
    else {
      if (vs.layout === 'blend') vs.setLayout('3d-focus');
      if (vs.highlightChanges) vs.setHighlightChanges(false);
    }
  }, [sourceType]);

  // Collapse the sidebar by default on tablet widths
  useEffect(() => {
    if (window.matchMedia?.('(max-width: 1023px)').matches) useUiStore.getState().setSidebarOpen(false);
  }, []);

  // Presentation: fullscreen when the browser allows it; leaving fullscreen (Esc) leaves presentation
  useEffect(() => {
    const el = rootRef.current;
    if (presenting) {
      if (el && !document.fullscreenElement && el.requestFullscreen) void el.requestFullscreen().catch(() => undefined);
      if (useCaseStore.getState().currentCase?.sourceType === 'xray-estimate' && !useViewerStore.getState().highlightChanges) {
        useViewerStore.getState().setHighlightChanges(true);
      }
    } else if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => undefined);
  }, [presenting]);
  useEffect(() => {
    const onChange = () => {
      const fs = document.fullscreenElement === rootRef.current && !!rootRef.current;
      useViewerStore.getState().setFullscreen(fs);
      if (!fs && useViewerStore.getState().presenting && !document.fullscreenElement) useViewerStore.getState().setPresenting(false);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  // leaving the page ends the presentation
  useEffect(() => () => useViewerStore.getState().setPresenting(false), []);

  return (
    <div className="fixed inset-0 overflow-hidden bg-bg text-[13px] text-fg">
      <PhoneNotice />
      <div ref={rootRef} className="hidden h-full flex-col bg-bg sm:flex" data-testid="workspace" data-presenting={presenting || undefined}>
        {!presenting && <TopBar />}
        <div className="relative flex min-h-0 flex-1">
          <main className="flex min-h-0 min-w-0 flex-1">
            <Viewport />
          </main>
          {sidebarOpen && !presenting && <RightSidebar />}
          {presenting && <PresentHint />}
        </div>
        {!presenting && <StatusBar />}
        <ImportCenter />
      </div>
    </div>
  );
}
