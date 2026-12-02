import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Box, ChevronDown, ChevronRight, FlaskConical, FolderOpen, Loader2, Upload, ArrowRight, ScanLine } from 'lucide-react';
import { AppPage } from '@/components/navigation/AppHeader';
import { DEMO_CASES } from '@/data/demoCases';
import { useGo } from '@/app/useGo';
import { startWithSample } from '@/features/xray-to-3d/LoadStep';
import { syncEstimateCase } from '@/features/xray-to-3d/estimateCase';
import { useEstimateInMemory } from '@/features/xray-to-3d/useEstimateInMemory';
import { detectBrowser, detectWebGL } from './systemChecks';

const SECONDARY = [
  { to: '/workspace', key: 'openWorkspace', icon: Box, testId: 'dashboard-open-workspace' },
  { to: '/workspace?import=1', key: 'import', icon: Upload, testId: 'dashboard-import' },
  { to: '/workspace?case=JV-DEMO-001', key: 'demo', icon: FolderOpen, testId: 'dashboard-demo' },
] as const;

export default function DashboardPage() {
  const { t } = useTranslation();
  const { go, pending } = useGo();
  const webgl = useMemo(detectWebGL, []);
  const browser = useMemo(detectBrowser, []);
  const estimate = useEstimateInMemory();
  const [statusOpen, setStatusOpen] = useState(false);
  const [sampleBusy, setSampleBusy] = useState(false);

  const status: Array<{ key: string; value: string; tone: 'ok' | 'warn' | 'muted' }> = [
    { key: 'webgl', value: webgl ? t('pages.dashboard.status.available', { v: webgl }) : t('pages.dashboard.status.unavailable'), tone: webgl ? 'ok' : 'warn' },
    { key: 'browser', value: browser, tone: 'muted' },
    { key: 'local', value: t('pages.dashboard.status.on'), tone: 'ok' },
    { key: 'xray', value: t('pages.dashboard.status.manual'), tone: 'ok' },
    { key: 'neural', value: t('pages.dashboard.status.notInstalled'), tone: 'muted' },
    { key: 'dicom', value: t('pages.dashboard.status.planned', { v: 'v0.5' }), tone: 'muted' },
    { key: 'ai', value: t('pages.dashboard.status.demoOnly'), tone: 'muted' },
    { key: 'version', value: t('common.version'), tone: 'muted' },
  ];

  const trySample = async () => {
    setSampleBusy(true);
    try {
      await startWithSample();
      await go('/xray');
    } finally {
      setSampleBusy(false);
    }
  };

  return (
    <AppPage>
      <h1 className="text-[22px] font-semibold tracking-tight text-fg">{t('pages.dashboard.title')}</h1>

      {/* the main path first */}
      <section className="mt-5 grid gap-5 overflow-hidden rounded-xl border border-accent/30 bg-gradient-to-br from-accent/10 via-bg-2 to-bg-2 p-6 lg:grid-cols-[1fr_auto]" data-testid="dashboard-xray-card">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[12px] font-semibold tracking-wider text-accent uppercase">
            <ScanLine size={14} aria-hidden />
            {t('pages.dashboard.actions.xray.title')}
          </p>
          <h2 className="mt-2 text-[22px] leading-snug font-semibold text-fg">{t('pages.dashboard.hero.title')}</h2>
          <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-fg-2">{t('pages.dashboard.hero.body')}</p>
          <p className="mt-3 text-[12px] text-warn">{t('viewer.estimatedLabel')}</p>
        </div>
        <div className="flex flex-col justify-center gap-2 lg:w-[260px]">
          {estimate && (
            <button
              type="button"
              data-testid="dashboard-continue-estimate"
              onClick={() => {
                syncEstimateCase();
                void go('/workspace');
              }}
              className="flex h-11 items-center justify-center gap-2 rounded-md border border-accent/50 px-4 text-[14px] font-medium text-fg hover:bg-accent/10"
            >
              {pending === '/workspace' && <Loader2 size={15} className="animate-spin" />}
              {t('pages.dashboard.hero.continue')}
            </button>
          )}
          <Link
            to="/xray"
            data-testid="dashboard-xray"
            className="flex h-11 items-center justify-center gap-2 rounded-md bg-accent px-4 text-[14px] font-medium text-bg hover:opacity-90"
          >
            {t('pages.dashboard.hero.start')}
            <ArrowRight size={15} />
          </Link>
          <button
            type="button"
            data-testid="dashboard-xray-sample"
            disabled={sampleBusy}
            onClick={() => void trySample()}
            className="flex h-11 items-center justify-center gap-2 rounded-md border border-line px-4 text-[14px] text-fg hover:bg-panel-hover disabled:opacity-60"
          >
            {sampleBusy ? <Loader2 size={15} className="animate-spin" /> : <FlaskConical size={15} />}
            {t('pages.dashboard.hero.sample')}
          </button>
        </div>
      </section>

      <div className="mt-4 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
        {SECONDARY.map(({ to, key, icon: Icon, testId }) => (
          <Link key={key} to={to} data-testid={testId} className="group flex items-start gap-3 bg-bg-2 p-4 transition-colors hover:bg-panel">
            <Icon size={17} className="mt-0.5 text-fg-2" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-fg">{t(`pages.dashboard.actions.${key}.title`)}</span>
              <span className="block text-[12.5px] text-fg-2">{t(`pages.dashboard.actions.${key}.desc`)}</span>
            </span>
            <ArrowRight size={15} className="mt-1 text-fg-3 transition-colors group-hover:text-fg" aria-hidden />
          </Link>
        ))}
      </div>

      <section aria-labelledby="recent" className="mt-8">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 id="recent" className="text-[13px] font-semibold tracking-wide text-fg-2 uppercase">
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
                <span className="hidden text-[11px] tracking-wide text-fg-3 uppercase sm:block">{t('pages.cases.synthetic')}</span>
                <ArrowRight size={15} className="text-fg-3 group-hover:text-accent" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[12px] text-fg-3">{t('common.syntheticLabel')}</p>
      </section>

      {/* system status: one line, details on demand */}
      <section className="mt-8" data-testid="system-status">
        <button
          type="button"
          aria-expanded={statusOpen}
          onClick={() => setStatusOpen((v) => !v)}
          className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-line px-3 py-2 text-left text-[12.5px] text-fg-2 hover:bg-panel"
        >
          {statusOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          <span className="font-medium text-fg">{t('pages.dashboard.status.title')}</span>
          <span className="flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${webgl ? 'bg-accent' : 'bg-warn'}`} aria-hidden />
            3D {webgl ? t('pages.dashboard.status.ok') : t('pages.dashboard.status.unavailable')}
          </span>
          <span>· {t('pages.dashboard.status.localShort')}</span>
          <span>· {t('pages.dashboard.status.neuralShort')}</span>
          <span className="ml-auto font-mono text-[11.5px] text-fg-3">{t('common.version')}</span>
        </button>
        {statusOpen && (
          <dl className="mt-2 divide-y divide-line rounded-lg border border-line text-[13px]">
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
        )}
      </section>
    </AppPage>
  );
}
