import { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Box, ChevronRight, FileUp, Loader2, Sparkles } from 'lucide-react';
import { AppPage } from '@/components/navigation/AppHeader';
import { Reveal, spotlight, useInView } from '@/components/motion';
import { DEMO_CASES } from '@/data/demoCases';
import { useGo } from '@/app/useGo';
import { startWithSample } from '@/features/xray-to-3d/LoadStep';
import { syncEstimateCase } from '@/features/xray-to-3d/estimateCase';
import { useEstimateInMemory } from '@/features/xray-to-3d/useEstimateInMemory';
import { detectBrowser, detectWebGL } from './systemChecks';

const JawScene = lazy(() => import('@/features/viewer3d/JawScene'));

const STEPS = ['1', '2', '3'] as const;
const ICON = { size: 18, strokeWidth: 1.75 } as const;

/** Live 3D on the hero card; stops rendering when scrolled away. */
function HeroModel() {
  const { t } = useTranslation();
  const { ref, inView } = useInView<HTMLDivElement>('100px');
  return (
    <div ref={ref} className="relative h-full min-h-[340px] max-lg:min-h-[280px]">
      <div className="absolute inset-0">
        <Suspense fallback={<div className="jv-stage h-full w-full" />}>
          <JawScene variant="hero" showSyntheticLabel={false} estimateLabel="bottom" paused={!inView} className="h-full w-full" />
        </Suspense>
      </div>
      {/* blend the stage into the text side */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#11131a] to-transparent max-lg:inset-x-0 max-lg:top-0 max-lg:h-16 max-lg:w-auto max-lg:bg-gradient-to-b"
      />
      <p className="pointer-events-none absolute top-3 right-4 z-10 text-[12px] text-fg-3">{t('ui.dashboard.liveCaption')}</p>
    </div>
  );
}

/**
 * Home: one obvious first step (X-ray → estimated 3D) on a big lit card with the live model,
 * then the quieter ways in (workspace, import, demo cases), then the system line.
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
    <AppPage title={t('pages.dashboard.title')} lead={t('pages.dashboard.lead')} wide>
      {/* the main path */}
      <section
        className="card jv-pop grid overflow-hidden rounded-[18px] lg:grid-cols-[1.08fr_1fr]"
        data-testid="dashboard-xray-card"
        aria-labelledby="dash-xray"
      >
        <div className="jv-stagger relative p-8 max-sm:p-5" style={{ ['--jv-stagger-base' as string]: '120ms' }}>
          <span className="eyebrow" style={{ ['--i' as string]: 0 }}>
            <span className="jv-live-dot" aria-hidden />
            {t('common.nav.xray')}
          </span>
          <h2 id="dash-xray" className="text-gradient mt-4 text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] max-sm:text-[22px]" style={{ ['--i' as string]: 1 }}>
            {t('pages.dashboard.hero.title')}
          </h2>
          <p className="mt-2.5 max-w-xl text-[14.5px] leading-relaxed text-fg-2" style={{ ['--i' as string]: 2 }}>
            {t('pages.dashboard.hero.body')}
          </p>

          <ol className="relative mt-6 space-y-3.5" style={{ ['--i' as string]: 3 }}>
            <span aria-hidden className="absolute top-3 bottom-3 left-[13.5px] w-px bg-gradient-to-b from-white/15 via-white/10 to-transparent" />
            {STEPS.map((k) => (
              <li key={k} className="relative flex items-start gap-3 text-[13.5px] text-fg-2">
                <span className="step-dot shrink-0 bg-panel">{k}</span>
                <span className="pt-[5px]">{t(`pages.dashboard.hero.steps.${k}`)}</span>
              </li>
            ))}
          </ol>

          <div className="mt-7 flex flex-wrap items-center gap-3" style={{ ['--i' as string]: 4 }}>
            {estimate ? (
              <>
                <button type="button" data-testid="dashboard-continue-estimate" onClick={continueEstimate} className="btn btn-primary btn-lg">
                  {pending === '/workspace' && <Loader2 size={15} className="animate-spin" />}
                  {t('pages.dashboard.hero.continue')}
                  <ArrowRight size={16} className="jv-arrow" aria-hidden />
                </button>
                <Link to="/xray" data-testid="dashboard-xray" className="btn btn-lg">
                  {t('pages.dashboard.hero.edit')}
                </Link>
              </>
            ) : (
              <>
                <Link to="/xray" data-testid="dashboard-xray" className="btn btn-primary btn-lg">
                  {t('pages.dashboard.hero.start')}
                  <ArrowRight size={16} className="jv-arrow" aria-hidden />
                </Link>
                <button
                  type="button"
                  data-testid="dashboard-xray-sample"
                  disabled={sampleBusy}
                  onClick={() => void trySample()}
                  className="btn btn-lg"
                >
                  {sampleBusy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} strokeWidth={1.75} aria-hidden />}
                  {t('pages.dashboard.hero.sample')}
                </button>
              </>
            )}
          </div>
          <p className="mt-5 text-[12px] text-fg-3" style={{ ['--i' as string]: 5 }}>
            {t('pages.dashboard.hero.note')}
          </p>
        </div>
        <div className="relative border-line max-lg:border-t lg:border-l">
          <HeroModel />
        </div>
      </section>

      {/* other ways in */}
      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <section aria-labelledby="dash-other" className="min-w-0">
          <h2 id="dash-other" className="label mb-3">
            {t('pages.dashboard.other')}
          </h2>
          <div className="grid gap-3">
            <Reveal i={0}>
              <Link
                to="/workspace"
                data-testid="dashboard-open-workspace"
                onPointerMove={spotlight}
                className="card card-interactive group flex items-center gap-3.5 p-4"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-line-strong bg-white/[0.04] text-accent">
                  <Box {...ICON} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-medium text-fg">{t('pages.dashboard.actions.openWorkspace.title')}</span>
                  <span className="block text-[13px] text-fg-3">{t('pages.dashboard.actions.openWorkspace.desc')}</span>
                </span>
                <ChevronRight size={16} strokeWidth={1.75} className="text-fg-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-fg" aria-hidden />
              </Link>
            </Reveal>
            <Reveal i={1}>
              <Link
                to="/workspace?import=1"
                data-testid="dashboard-import"
                onPointerMove={spotlight}
                className="card card-interactive group flex items-center gap-3.5 p-4"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-line-strong bg-white/[0.04] text-accent">
                  <FileUp {...ICON} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-medium text-fg">{t('pages.dashboard.actions.import.title')}</span>
                  <span className="block text-[13px] text-fg-3">{t('pages.dashboard.actions.import.desc')}</span>
                </span>
                <ChevronRight size={16} strokeWidth={1.75} className="text-fg-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-fg" aria-hidden />
              </Link>
            </Reveal>
          </div>
        </section>

        <section aria-labelledby="dash-demo" className="min-w-0">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="dash-demo" className="label">
              {t('pages.dashboard.recent')}
            </h2>
            <Link to="/cases" className="group inline-flex items-center gap-1 text-[13px] font-medium text-accent">
              {t('pages.dashboard.allCases')}
              <ArrowRight size={13} className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3">
            {DEMO_CASES.map((c, i) => (
              <Reveal as="li" key={c.id} i={i}>
                <Link
                  to={`/workspace?case=${c.id}`}
                  data-testid={`dashboard-case-${c.id}`}
                  onPointerMove={spotlight}
                  className="card card-interactive group block h-full overflow-hidden"
                >
                  <span className="jv-stage relative block aspect-[4/3] overflow-hidden border-b border-line">
                    <img
                      src={`/thumbs/${c.id}.jpg`}
                      alt=""
                      loading="lazy"
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  </span>
                  <span className="block p-3.5">
                    <span className="block text-[13.5px] font-medium text-fg">{t(c.titleKey)}</span>
                    <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-snug text-fg-3">{t(c.descriptionKey)}</span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
          <p className="mt-2.5 text-[12px] text-fg-3">{t('common.syntheticLabel')}</p>
        </section>
      </div>

      {/* system status: one quiet line, details on demand */}
      <section className="mt-12 text-[13px] text-fg-3" data-testid="system-status">
        <button
          type="button"
          aria-expanded={statusOpen}
          onClick={() => setStatusOpen((v) => !v)}
          className="glass flex w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-4 py-3 text-left transition-colors hover:text-fg-2"
        >
          <ChevronRight size={14} className={`transition-transform duration-200 ${statusOpen ? 'rotate-90' : ''}`} aria-hidden />
          <span className="font-medium text-fg-2">{t('pages.dashboard.status.title')}</span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${webgl ? 'bg-ok' : 'bg-error'}`} aria-hidden />
              3D {webgl ? t('pages.dashboard.status.ok') : t('pages.dashboard.status.unavailable')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden />
              {t('pages.dashboard.status.localShort')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-fg-3" aria-hidden />
              {t('pages.dashboard.status.neuralShort')}
            </span>
            <span>{t('common.version')}</span>
          </span>
        </button>
        {statusOpen && (
          <dl className="jv-pop mt-3 grid max-w-xl grid-cols-[180px_1fr] gap-x-4 gap-y-1.5 px-4 max-sm:grid-cols-1">
            {status.map((s) => (
              <div key={s.key} className="contents">
                <dt>{t(`pages.dashboard.status.${s.key}Label`)}</dt>
                <dd className="text-fg-2 max-sm:mb-1.5">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
    </AppPage>
  );
}
