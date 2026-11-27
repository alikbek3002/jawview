import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Camera,
  Download,
  FileJson,
  FileText,
  FolderOpen,
  Lock,
  MonitorSmartphone,
  PanelRight,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { Tooltip } from '@/components/ui/Tooltip';
import { DEMO_CASES } from '@/data/demoCases';
import { useCaseStore } from '@/stores/caseStore';
import { useUiStore } from '@/stores/uiStore';
import { exportDemoGlb, exportNotes, exportScreenshot } from '@/features/export';
import { Menu, MenuItem, MenuSeparator } from './Menu';

export function TopBar() {
  const { t } = useTranslation();
  const currentCase = useCaseStore((s) => s.currentCase);
  const loadDemoCase = useCaseStore((s) => s.loadDemoCase);
  const clearSession = useCaseStore((s) => s.clearSession);
  const setImportOpen = useUiStore((s) => s.setImportOpen);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const [glbError, setGlbError] = useState(false);

  const title = currentCase ? (currentCase.titleIsKey ? t(currentCase.title) : currentCase.title) : t('workspace.noCase');
  const isDemo = currentCase?.isDemo ?? true;

  const navBtn = 'flex h-8 shrink-0 items-center whitespace-nowrap gap-1.5 rounded-sm px-2 text-[13px] text-fg-2 hover:bg-panel-hover hover:text-fg';

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-panel px-3" data-testid="topbar">
      <Logo to="/dashboard" />
      <span className="mx-1 h-5 w-px bg-line" aria-hidden />
      <span className="hidden text-[13px] whitespace-nowrap text-fg-3 2xl:inline">{t('workspace.title')}</span>
      <span className="hidden text-fg-3 2xl:inline" aria-hidden>
        /
      </span>
      <div className="flex min-w-0 items-center gap-2">
        <span className="truncate text-[13px] font-medium text-fg" data-testid="case-title" title={title}>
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
            {currentCase.sourceType === 'xray-estimate'
              ? t('workspace.badge.xray')
              : isDemo
                ? t('workspace.badge.demo')
                : t('workspace.badge.local')}
          </span>
        )}
        {currentCase?.sourceType === 'xray-estimate' && (
          <Link to="/xray" data-testid="edit-estimate" className="shrink-0 text-[12px] whitespace-nowrap text-accent hover:underline">
            {t('workspace.xray.edit')}
          </Link>
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-0.5">
        <button type="button" data-testid="topbar-import" onClick={() => setImportOpen(true)} className={navBtn}>
          <Upload size={14} />
          <span className="hidden lg:inline">{t('workspace.topbar.import')}</span>
        </button>

        <Menu testId="demo-case-menu" label={t('workspace.topbar.demoCase')} icon={<FolderOpen size={14} />}>
          {(close) =>
            DEMO_CASES.map((d) => (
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
            ))
          }
        </Menu>

        <Menu testId="export-menu" label={t('workspace.topbar.export')} icon={<Download size={14} />} align="right">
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

        <Menu testId="session-menu" label={t('workspace.topbar.session')} icon={<Trash2 size={14} />} align="right">
          {(close) => (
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
          )}
        </Menu>

        <span className="mx-1 h-5 w-px bg-line" aria-hidden />

        <Link to="/patient" className={navBtn} data-testid="topbar-patient">
          <MonitorSmartphone size={14} />
          <span className="hidden min-[1400px]:inline">{t('workspace.topbar.patient')}</span>
        </Link>
        <Tooltip label={t('workspace.topbar.settings')} side="bottom">
          <Link to="/settings" className={navBtn} aria-label={t('workspace.topbar.settings')} data-testid="topbar-settings">
            <Settings size={14} />
          </Link>
        </Tooltip>
        <LanguageSwitcher className="mx-1 shrink-0" />
        <Tooltip label={t('common.localOnlyHint')} side="bottom">
          <span
            tabIndex={0}
            data-testid="local-indicator"
            className="flex h-8 items-center gap-1.5 rounded-sm px-2 text-[12px] text-accent"
            aria-label={`${t('common.localOnly')}: ${t('common.localOnlyHint')}`}
          >
            <Lock size={13} />
            <span className="hidden 2xl:inline">{t('common.localOnly')}</span>
          </span>
        </Tooltip>
        <button
          type="button"
          onClick={toggleSidebar}
          aria-pressed={sidebarOpen}
          aria-label={t('workspace.topbar.toggleSidebar')}
          title={t('workspace.topbar.toggleSidebar')}
          data-testid="sidebar-toggle"
          className={`${navBtn} ${sidebarOpen ? 'text-fg' : ''}`}
        >
          <PanelRight size={14} />
        </button>
      </div>
    </header>
  );
}

export default TopBar;
