import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Box, FolderOpen, Upload, ArrowRight, ScanLine } from 'lucide-react';
import { AppPage } from '@/components/navigation/AppHeader';
import { DEMO_CASES } from '@/data/demoCases';
import { detectBrowser, detectWebGL } from './systemChecks';

const ACTIONS = [
  { to: '/workspace', key: 'openWorkspace', icon: Box, testId: 'dashboard-open-workspace' },
  { to: '/workspace?import=1', key: 'import', icon: Upload, testId: 'dashboard-import' },
  { to: '/workspace?case=JV-DEMO-001', key: 'demo', icon: FolderOpen, testId: 'dashboard-demo' },
  { to: '/xray', key: 'xray', icon: ScanLine, testId: 'dashboard-xray' },
] as const;

export default function DashboardPage() {
  const { t } = useTranslation();
  const webgl = useMemo(detectWebGL, []);
  const browser = useMemo(detectBrowser, []);

  const status: Array<{ key: string; value: string; tone: 'ok' | 'warn' | 'muted' }> = [
    { key: 'webgl', value: webgl ? t('pages.dashboard.status.available', { v: webgl }) : t('pages.dashboard.status.unavailable'), tone: webgl ? 'ok' : 'warn' },
    { key: 'browser', value: browser, tone: 'muted' },
    { key: 'local', value: t('pages.dashboard.status.on'), tone: 'ok' },
    { key: 'dicom', value: t('pages.dashboard.status.planned', { v: 'v0.5' }), tone: 'muted' },
    { key: 'xray', value: t('pages.dashboard.status.manual'), tone: 'ok' },
    { key: 'neural', value: t('pages.dashboard.status.notInstalled'), tone: 'muted' },
    { key: 'ai', value: t('pages.dashboard.status.demoOnly'), tone: 'muted' },
    { key: 'version', value: t('common.version'), tone: 'muted' },
  ];

  return (
    <AppPage>
      <h1 className="text-[22px] font-semibold tracking-tight text-fg">{t('pages.dashboard.title')}</h1>
      <p className="mt-1 text-fg-2">{t('pages.dashboard.subtitle')}</p>

      <div className="mt-6 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {ACTIONS.map(({ to, key, icon: Icon, testId }) => (
          <Link key={key} to={to} data-testid={testId} className="group flex items-start gap-3 bg-bg-2 p-4 transition-colors hover:bg-panel">
            <Icon size={18} className="mt-0.5 text-accent" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-fg">{t(`pages.dashboard.actions.${key}.title`)}</span>
              <span className="block text-[12.5px] text-fg-2">{t(`pages.dashboard.actions.${key}.desc`)}</span>
            </span>
            <ArrowRight size={15} className="mt-1 text-fg-3 transition-colors group-hover:text-fg" aria-hidden />
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <section aria-labelledby="recent">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="recent" className="text-[13px] font-semibold uppercase tracking-wide text-fg-2">
              {t('pages.dashboard.recent')}
            </h2>
            <Link to="/cases" className="text-[12.5px] text-fg-2 hover:text-fg">
              {t('pages.dashboard.allCases')}
            </Link>
          </div>
          <ul className="divide-y divide-line rounded-lg border border-line">
            {DEMO_CASES.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/workspace?case=${c.id}`}
                  data-testid={`dashboard-case-${c.id}`}
                  className="group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-panel"
                >
                  <span className="w-28 shrink-0 font-mono text-[12px] text-fg-3">{c.id}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-fg">{t(c.titleKey)}</span>
                    <span className="block truncate text-[12.5px] text-fg-2">{t(c.descriptionKey)}</span>
                  </span>
                  <span className="hidden text-[11px] uppercase tracking-wide text-fg-3 sm:block">{t('pages.cases.synthetic')}</span>
                  <ArrowRight size={15} className="text-fg-3 group-hover:text-accent" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12px] text-fg-3">{t('common.syntheticLabel')}</p>
        </section>

        <section aria-labelledby="sys" data-testid="system-status">
          <h2 id="sys" className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-fg-2">
            {t('pages.dashboard.status.title')}
          </h2>
          <dl className="divide-y divide-line rounded-lg border border-line text-[13px]">
            {status.map((s) => (
              <div key={s.key} className="flex items-center justify-between gap-3 px-3 py-2">
                <dt className="text-fg-2">{t(`pages.dashboard.status.${s.key}Label`)}</dt>
                <dd className="flex items-center gap-1.5 text-right text-fg">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${s.tone === 'ok' ? 'bg-accent' : s.tone === 'warn' ? 'bg-warn' : 'bg-fg-3'}`}
                    aria-hidden
                  />
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </AppPage>
  );
}
