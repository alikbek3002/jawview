import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Loader2 } from 'lucide-react';
import { AppPage } from '@/components/navigation/AppHeader';
import { DEMO_CASES } from '@/data/demoCases';
import { useGo } from '@/app/useGo';
import { startWithSample } from '@/features/xray-to-3d/LoadStep';
import { syncEstimateCase } from '@/features/xray-to-3d/estimateCase';
import { useEstimateInMemory } from '@/features/xray-to-3d/useEstimateInMemory';
import { detectBrowser, detectWebGL } from './systemChecks';

const STEPS = ['1', '2', '3'] as const;

/**
 * Home: one obvious first step (X-ray → estimated 3D), then the quieter ways in
 * (workspace, import, demo cases), then the system line.
 */
export default function DashboardPage() {
  const { t } = useTranslation();
  const { go, pending } = useGo();
  const webgl = useMemo(detectWebGL, []);
  const browser = useMemo(detectBrowser, []);
  const estimate = useEstimateInMemory();
  const [statusOpen, setStatusOpen] = useState(false);
  const [sampleBusy, setSampleBusy] = useState(false);

  const status: Array<{ key: string; value: string }> = [
    { key: 'webgl', value: webgl ? t('pages.dashboard.status.available', { v: webgl }) : t('pages.dashboard.status.unavailable') },
    { key: 'browser', value: browser },
    { key: 'local', value: t('pages.dashboard.status.on') },
    { key: 'xray', value: t('pages.dashboard.status.manual') },
    { key: 'neural', value: t('pages.dashboard.status.notInstalled') },
    { key: 'dicom', value: t('pages.dashboard.status.planned', { v: 'v0.5' }) },
    { key: 'ai', value: t('pages.dashboard.status.demoOnly') },
    { key: 'version', value: t('common.version') },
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

  const continueEstimate = () => {
    syncEstimateCase();
    void go('/workspace');
  };

  return (
    <AppPage title={t('pages.dashboard.title')} lead={t('pages.dashboard.lead')}>
      {/* the main path */}
      <section className="card p-6 max-sm:p-4" data-testid="dashboard-xray-card" aria-labelledby="dash-xray">
        <h2 id="dash-xray" className="text-[18px] font-semibold text-fg">
          {t('pages.dashboard.hero.title')}
        </h2>
        <p className="mt-1.5 max-w-2xl text-[14px] text-fg-2">{t('pages.dashboard.hero.body')}</p>

        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {STEPS.map((k) => (
            <li key={k} className="flex gap-3 text-[13px] text-fg-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line-strong text-[12px] font-semibold text-fg">
                {k}
              </span>
              <span className="pt-0.5">{t(`pages.dashboard.hero.steps.${k}`)}</span>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {estimate ? (
            <>
              <button type="button" data-testid="dashboard-continue-estimate" onClick={continueEstimate} className="btn btn-primary btn-lg">
                {pending === '/workspace' && <Loader2 size={15} className="animate-spin" />}
                {t('pages.dashboard.hero.continue')}
              </button>
              <Link to="/xray" data-testid="dashboard-xray" className="btn btn-lg">
                {t('pages.dashboard.hero.edit')}
              </Link>
            </>
          ) : (
            <>
              <Link to="/xray" data-testid="dashboard-xray" className="btn btn-primary btn-lg">
                {t('pages.dashboard.hero.start')}
              </Link>
              <button
                type="button"
                data-testid="dashboard-xray-sample"
                disabled={sampleBusy}
                onClick={() => void trySample()}
                className="btn btn-lg"
              >
                {sampleBusy && <Loader2 size={15} className="animate-spin" />}
                {t('pages.dashboard.hero.sample')}
              </button>
            </>
          )}
        </div>
        <p className="mt-4 text-[12px] text-fg-3">{t('pages.dashboard.hero.note')}</p>
      </section>

      {/* other ways in */}
      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <section aria-labelledby="dash-other" className="min-w-0">
          <h2 id="dash-other" className="label mb-2">
            {t('pages.dashboard.other')}
          </h2>
          <ul className="divide-y divide-line border-y border-line">
            <li>
              <Link to="/workspace" data-testid="dashboard-open-workspace" className="group flex items-center gap-3 py-3 hover:text-fg">
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] text-fg">{t('pages.dashboard.actions.openWorkspace.title')}</span>
                  <span className="block text-[13px] text-fg-3">{t('pages.dashboard.actions.openWorkspace.desc')}</span>
                </span>
                <ChevronRight size={16} className="text-fg-3 group-hover:text-fg" aria-hidden />
              </Link>
            </li>
            <li>
              <Link to="/workspace?import=1" data-testid="dashboard-import" className="group flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] text-fg">{t('pages.dashboard.actions.import.title')}</span>
                  <span className="block text-[13px] text-fg-3">{t('pages.dashboard.actions.import.desc')}</span>
                </span>
                <ChevronRight size={16} className="text-fg-3 group-hover:text-fg" aria-hidden />
              </Link>
            </li>
          </ul>
        </section>

        <section aria-labelledby="dash-demo" className="min-w-0">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="dash-demo" className="label">
              {t('pages.dashboard.recent')}
            </h2>
            <Link to="/cases" className="text-[13px] text-accent hover:underline">
              {t('pages.dashboard.allCases')}
            </Link>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {DEMO_CASES.map((c) => (
              <li key={c.id}>
                <Link to={`/workspace?case=${c.id}`} data-testid={`dashboard-case-${c.id}`} className="group flex items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] text-fg">{t(c.titleKey)}</span>
                    <span className="block truncate text-[13px] text-fg-3">{t(c.descriptionKey)}</span>
                  </span>
                  <ChevronRight size={16} className="text-fg-3 group-hover:text-fg" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12px] text-fg-3">{t('common.syntheticLabel')}</p>
        </section>
      </div>

      {/* system status: one quiet line, details on demand */}
      <section className="mt-10 text-[13px] text-fg-3" data-testid="system-status">
        <button
          type="button"
          aria-expanded={statusOpen}
          onClick={() => setStatusOpen((v) => !v)}
          className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-sm text-left hover:text-fg-2"
        >
          <ChevronRight size={14} className={`transition-transform ${statusOpen ? 'rotate-90' : ''}`} aria-hidden />
          <span>{t('pages.dashboard.status.title')}:</span>
          <span>
            3D {webgl ? t('pages.dashboard.status.ok') : t('pages.dashboard.status.unavailable')} · {t('pages.dashboard.status.localShort')} ·{' '}
            {t('pages.dashboard.status.neuralShort')} · {t('common.version')}
          </span>
        </button>
        {statusOpen && (
          <dl className="mt-3 grid max-w-xl grid-cols-[180px_1fr] gap-x-4 gap-y-1.5 pl-6">
            {status.map((s) => (
              <div key={s.key} className="contents">
                <dt>{t(`pages.dashboard.status.${s.key}Label`)}</dt>
                <dd className="text-fg-2">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
    </AppPage>
  );
}
