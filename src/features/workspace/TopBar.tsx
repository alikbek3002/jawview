import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, Loader2, MoreHorizontal, Pencil } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { DEMO_CASES } from '@/data/demoCases';
import { useCaseStore } from '@/stores/caseStore';
import { caseTitle } from '@/stores/caseTitle';
import { useUiStore } from '@/stores/uiStore';
import { useViewerStore } from '@/stores/viewerStore';
import { useGo } from '@/app/useGo';
import { exportDemoGlb, exportNotes, exportScreenshot } from '@/features/export';
import { renameEstimate } from '@/features/xray-to-3d/estimateCase';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from './Menu';

/** Case name; an X-ray estimate can be renamed in place (the name stays in memory only). */
function CaseName() {
  const { t } = useTranslation();
  const currentCase = useCaseStore((s) => s.currentCase);
  const [editing, setEditing] = useState<string | null>(null);
  const title = currentCase ? caseTitle(currentCase, t) : t('workspace.noCase');
  const isXray = currentCase?.sourceType === 'xray-estimate';

  if (editing !== null) {
    const commit = () => {
      if (editing.trim()) renameEstimate(editing);
      setEditing(null);
    };
    return (
      <form
        className="flex min-w-0 items-center gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          commit();
        }}
      >
        <input
          autoFocus
          value={editing}
          maxLength={80}
          onChange={(e) => setEditing(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && setEditing(null)}
          onBlur={commit}
          aria-label={t('workspace.topbar.rename')}
          data-testid="case-title-input"
          className="field h-8 w-[min(320px,30vw)] text-[14px] font-semibold"
        />
        <button type="submit" className="btn btn-ghost btn-icon btn-sm" aria-label={t('workspace.topbar.renameSave')}>
          <Check size={15} />
        </button>
      </form>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-1">
      <span className="truncate text-[14px] font-semibold text-fg" data-testid="case-title" title={title}>
        {title}
      </span>
      {isXray && (
        <button
          type="button"
          data-testid="case-rename"
          onClick={() => setEditing(title)}
          className="btn btn-ghost btn-icon btn-sm shrink-0"
          aria-label={t('workspace.topbar.rename')}
          title={t('workspace.topbar.rename')}
        >
          <Pencil size={13} />
        </button>
      )}
    </div>
  );
}

/**
 * The case on the left, the next actions on the right: (Edit annotation), Show the patient,
 * Export, More. The language is not here — it is chosen once, in Settings.
 */
export function TopBar() {
  const { t } = useTranslation();
  const { go, pending } = useGo();
  const currentCase = useCaseStore((s) => s.currentCase);
  const loadDemoCase = useCaseStore((s) => s.loadDemoCase);
  const clearSession = useCaseStore((s) => s.clearSession);
  const setImportOpen = useUiStore((s) => s.setImportOpen);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const setSidebarTab = useUiStore((s) => s.setSidebarTab);
  const setSidebarOpen = useUiStore((s) => s.setSidebarOpen);
  const showGrid = useViewerStore((s) => s.showGrid);
  const toggleGrid = useViewerStore((s) => s.toggleGrid);
  const [glbError, setGlbError] = useState(false);

  const isDemo = currentCase?.isDemo ?? true;
  const isXray = currentCase?.sourceType === 'xray-estimate';
  const sourceKey = isXray ? 'xray' : isDemo ? 'demo' : 'local';

  return (
    <header className="glass relative z-20 flex h-[52px] shrink-0 items-center gap-3 rounded-none border-0 px-3 shadow-none" data-testid="topbar">
      <div className="hairline absolute inset-x-0 bottom-0" aria-hidden />
      <Logo to="/dashboard" compact />
      <nav aria-label={t('pages.nav.label')} className="flex min-w-0 items-center gap-2 text-[13px]">
        <Link to="/cases" className="shrink-0 text-fg-3 transition-colors hover:text-fg max-md:hidden">
          {t('common.nav.cases')}
        </Link>
        <span className="text-fg-3 max-md:hidden" aria-hidden>
          /
        </span>
        <CaseName />
        {currentCase && (
          <span
            data-testid="case-badge"
            data-source={currentCase.sourceType}
            className="shrink-0 truncate text-[12.5px] text-fg-3 max-lg:hidden"
          >
            {t(`workspace.badge.${sourceKey}`)}
          </span>
        )}
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        {isXray && (
          <Link to="/xray" data-testid="edit-estimate" className="btn max-lg:hidden">
            {t('workspace.xray.edit')}
          </Link>
        )}
        <button type="button" data-testid="topbar-patient" onClick={() => void go('/patient')} className="btn btn-primary">
          {pending === '/patient' && <Loader2 size={14} className="animate-spin" />}
          {t('workspace.topbar.patient')}
        </button>

        <Menu testId="export-menu" label={t('workspace.topbar.export')} align="right" showLabel trailing={<ChevronDown size={14} className="text-fg-3" />}>
          {(close) => (
            <>
              <MenuItem
                testId="export-screenshot"
                onClick={() => {
                  void exportScreenshot();
                  close();
                }}
              >
                {t('workspace.export.screenshot')}
              </MenuItem>
              <MenuItem
                testId="export-glb"
                disabled={!isDemo}
                hint={!isDemo ? t('workspace.export.glbDisabled') : glbError ? t('workspace.export.glbFailed') : undefined}
                onClick={() => {
                  void exportDemoGlb().then((ok) => {
                    setGlbError(!ok);
                    if (ok) close();
                  });
                }}
              >
                {t('workspace.export.glb')}
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                testId="export-notes-json"
                disabled={!currentCase}
                onClick={() => {
                  if (currentCase) exportNotes(currentCase, 'json');
                  close();
                }}
              >
                {t('workspace.export.notesJson')}
              </MenuItem>
              <MenuItem
                testId="export-notes-txt"
                disabled={!currentCase}
                onClick={() => {
                  if (currentCase) exportNotes(currentCase, 'txt');
                  close();
                }}
              >
                {t('workspace.export.notesTxt')}
              </MenuItem>
              <p className="px-3 pt-2 pb-1.5 text-[12px] text-fg-3">{t('workspace.export.note')}</p>
            </>
          )}
        </Menu>

        <Menu testId="more-menu" label={t('workspace.topbar.more')} align="right" icon={<MoreHorizontal size={16} />} iconOnly>
          {(close) => (
            <>
              {isXray && (
                <>
                  <Link to="/xray" role="menuitem" className="flex w-full items-center px-3 py-2 text-left text-[13px] text-fg hover:bg-panel-hover lg:hidden">
                    {t('workspace.xray.edit')}
                  </Link>
                  <MenuSeparator className="lg:hidden" />
                </>
              )}
              <MenuItem
                testId="topbar-import"
                onClick={() => {
                  setImportOpen(true);
                  close();
                }}
              >
                {t('workspace.topbar.import')}
              </MenuItem>
              <MenuSeparator />
              <MenuLabel>{t('workspace.topbar.demoCase')}</MenuLabel>
              {DEMO_CASES.map((d) => (
                <MenuItem
                  key={d.id}
                  testId={`demo-case-${d.id}`}
                  active={currentCase?.id === d.id}
                  onClick={() => {
                    loadDemoCase(d.id);
                    close();
                  }}
                >
                  {t(d.titleKey)}
                </MenuItem>
              ))}
              <MenuSeparator />
              <MenuItem testId="sidebar-toggle" active={sidebarOpen} onClick={() => { toggleSidebar(); close(); }}>
                {sidebarOpen ? t('workspace.topbar.hideSidebar') : t('workspace.topbar.showSidebar')}
              </MenuItem>
              <MenuItem testId="tool-grid" active={showGrid} onClick={() => { toggleGrid(); close(); }}>
                {showGrid ? t('workspace.topbar.hideGrid') : t('workspace.topbar.showGrid')}
              </MenuItem>
              <MenuItem
                testId="menu-ai-studio"
                hint={t('workspace.topbar.aiStudioHint')}
                onClick={() => {
                  setSidebarOpen(true);
                  setSidebarTab('ai');
                  close();
                }}
              >
                {t('workspace.topbar.aiStudio')}
              </MenuItem>
              <Link
                to="/settings"
                role="menuitem"
                data-testid="topbar-settings"
                className="flex w-full items-center px-3 py-2 text-left text-[13px] text-fg hover:bg-panel-hover"
              >
                {t('workspace.topbar.settings')}
              </Link>
              <MenuSeparator />
              <MenuItem
                testId="clear-session"
                hint={t('workspace.topbar.clearSessionHint')}
                onClick={() => {
                  clearSession();
                  close();
                }}
              >
                {t('workspace.topbar.clearSession')}
              </MenuItem>
            </>
          )}
        </Menu>
      </div>
    </header>
  );
}

export default TopBar;
