import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Camera,
  Download,
  FileJson,
  FileText,
  FlaskConical,
  FolderOpen,
  Loader2,
  MonitorSmartphone,
  MoreHorizontal,
  PanelRight,
  Pencil,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { DEMO_CASES } from '@/data/demoCases';
import { useCaseStore } from '@/stores/caseStore';
import { useUiStore } from '@/stores/uiStore';
import { useGo } from '@/app/useGo';
import { exportDemoGlb, exportNotes, exportScreenshot } from '@/features/export';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from './Menu';

/**
 * Five things only: the case, "Show the patient", export, "…" for everything else, language.
 * (Was 11 controls that collapsed into unreadable icons at 1280×720.)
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
  const [glbError, setGlbError] = useState(false);

  const title = currentCase ? (currentCase.titleIsKey ? t(currentCase.title) : currentCase.title) : t('workspace.noCase');
  const isDemo = currentCase?.isDemo ?? true;
  const isXray = currentCase?.sourceType === 'xray-estimate';

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-panel px-3" data-testid="topbar">
      <Logo to="/dashboard" />
      <span className="mx-1 h-5 w-px bg-line" aria-hidden />
      <Link to="/cases" className="hidden text-[13px] whitespace-nowrap text-fg-3 hover:text-fg-2 xl:inline">
        {t('common.nav.cases')}
      </Link>
      <span className="hidden text-fg-3 xl:inline" aria-hidden>
        /
      </span>
      <div className="flex min-w-0 items-center gap-2">
        <span className="truncate text-[14px] font-semibold text-fg" data-testid="case-title" title={title}>
          {title}
        </span>
        {currentCase && (
          <span
            data-testid="case-badge"
            data-source={currentCase.sourceType}
            className={`shrink-0 rounded-sm border px-1.5 py-px text-[10.5px] tracking-wide uppercase ${
              isDemo ? 'border-line text-fg-3' : 'border-warn/40 text-warn'
            }`}
          >
            {isXray ? t('workspace.badge.xray') : isDemo ? t('workspace.badge.demo') : t('workspace.badge.local')}
          </span>
        )}
        {isXray && (
          <Link
            to="/xray"
            data-testid="edit-estimate"
            className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[12.5px] whitespace-nowrap text-accent hover:bg-panel-hover"
          >
            <Pencil size={12} />
            {t('workspace.xray.edit')}
          </Link>
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          data-testid="topbar-patient"
          onClick={() => void go('/patient')}
          className="flex h-9 items-center gap-1.5 rounded-md bg-accent px-3 text-[13px] font-medium whitespace-nowrap text-bg hover:opacity-90"
        >
          {pending === '/patient' ? <Loader2 size={14} className="animate-spin" /> : <MonitorSmartphone size={14} />}
          {t('workspace.topbar.patient')}
        </button>

        <Menu testId="export-menu" label={t('workspace.topbar.export')} icon={<Download size={14} />} align="right" showLabel>
          {(close) => (
            <>
              <MenuItem
                testId="export-screenshot"
                icon={<Camera size={13} />}
                onClick={() => {
                  void exportScreenshot();
                  close();
                }}
              >
                {t('workspace.export.screenshot')}
              </MenuItem>
              <MenuItem
                testId="export-glb"
                icon={<Box size={13} />}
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
                icon={<FileJson size={13} />}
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
                icon={<FileText size={13} />}
                disabled={!currentCase}
                onClick={() => {
                  if (currentCase) exportNotes(currentCase, 'txt');
                  close();
                }}
              >
                {t('workspace.export.notesTxt')}
              </MenuItem>
              <p className="px-3 pt-1.5 pb-1 text-[11px] text-fg-3">{t('workspace.export.note')}</p>
            </>
          )}
        </Menu>

        <Menu
          testId="more-menu"
          label={t('workspace.topbar.more')}
          icon={<MoreHorizontal size={16} />}
          align="right"
          chevron={false}
        >
          {(close) => (
            <>
              <MenuItem
                testId="topbar-import"
                icon={<Upload size={13} />}
                onClick={() => {
                  setImportOpen(true);
                  close();
                }}
              >
                {t('workspace.topbar.import')}
              </MenuItem>
              <MenuSeparator />
              <MenuLabel icon={<FolderOpen size={12} />}>{t('workspace.topbar.demoCase')}</MenuLabel>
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
                  <span className="block">{t(d.titleKey)}</span>
                  <span className="block font-mono text-[10.5px] text-fg-3">{d.id}</span>
                </MenuItem>
              ))}
              <MenuSeparator />
              <MenuItem
                testId="menu-ai-studio"
                icon={<FlaskConical size={13} />}
                hint={t('workspace.topbar.aiStudioHint')}
                onClick={() => {
                  setSidebarOpen(true);
                  setSidebarTab('ai');
                  close();
                }}
              >
                {t('workspace.topbar.aiStudio')}
              </MenuItem>
              <MenuItem
                testId="sidebar-toggle"
                icon={<PanelRight size={13} />}
                active={sidebarOpen}
                onClick={() => {
                  toggleSidebar();
                  close();
                }}
              >
                {t('workspace.topbar.toggleSidebar')}
              </MenuItem>
              <Link
                to="/settings"
                role="menuitem"
                data-testid="topbar-settings"
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] text-fg hover:bg-panel-hover"
              >
                <Settings size={13} className="text-fg-3" />
                {t('workspace.topbar.settings')}
              </Link>
              <MenuSeparator />
              <MenuItem
                testId="clear-session"
                icon={<Trash2 size={13} />}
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

        <LanguageSwitcher className="ml-1 shrink-0" />
      </div>
    </header>
  );
}

export default TopBar;
