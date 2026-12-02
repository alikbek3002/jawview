import { useCallback, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MonitorSmartphone } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { Disclaimer } from '@/components/ui/Disclaimer';
import { DEMO_CASES } from '@/data/demoCases';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';
import { useUiStore } from '@/stores/uiStore';
import { TopBar } from '@/features/workspace/TopBar';
import { LeftToolbar } from '@/features/workspace/LeftToolbar';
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
      <div className="flex items-center justify-between">
        <Logo />
        <LanguageSwitcher />
      </div>
      <div className="flex flex-1 flex-col justify-center gap-3">
        <MonitorSmartphone size={22} className="text-fg-3" />
        <h1 className="text-[16px] font-semibold text-fg">{t('workspace.mobile.title')}</h1>
        <p className="text-[13px] leading-relaxed text-fg-2">{t('workspace.mobile.body')}</p>
        <Link to="/patient" className="mt-2 inline-flex h-10 items-center justify-center rounded-md bg-accent px-4 text-[14px] font-medium text-bg">
          {t('workspace.mobile.cta')}
        </Link>
      </div>
      <Disclaimer />
    </div>
  );
}

export default function WorkspacePage() {
  const [params] = useSearchParams();
  const rootRef = useRef<HTMLDivElement>(null);
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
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

  // An estimate opens "side by side" with its X-ray; other cases have no X-ray views
  const sourceType = useCaseStore((s) => s.currentCase?.sourceType);
  useEffect(() => {
    const vs = useViewerStore.getState();
    if (sourceType === 'xray-estimate') vs.setLayout('split');
    else if (vs.layout === 'blend') vs.setLayout('3d-focus');
  }, [sourceType]);

  // Collapse the sidebar by default on tablet widths
  useEffect(() => {
    if (window.matchMedia?.('(max-width: 1023px)').matches) useUiStore.getState().setSidebarOpen(false);
  }, []);

  // Fullscreen API on the workspace root
  useEffect(() => {
    const onChange = () => useViewerStore.getState().setFullscreen(document.fullscreenElement === rootRef.current && !!rootRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  const toggleFullscreen = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else if (el.requestFullscreen) void el.requestFullscreen().catch(() => useViewerStore.getState().setFullscreen(false));
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden bg-bg text-[13px] text-fg">
      <PhoneNotice />
      <div ref={rootRef} className="hidden h-full flex-col bg-bg sm:flex" data-testid="workspace">
        <TopBar />
        <div className="relative flex min-h-0 flex-1">
          <LeftToolbar onToggleFullscreen={toggleFullscreen} />
          <main className="flex min-h-0 min-w-0 flex-1">
            <Viewport />
          </main>
          {sidebarOpen && <RightSidebar />}
        </div>
        <StatusBar />
        <ImportCenter />
      </div>
    </div>
  );
}
