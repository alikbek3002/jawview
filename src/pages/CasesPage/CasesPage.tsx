import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ImagePlus, Loader2, ScanLine } from 'lucide-react';
import { AppPage } from '@/components/navigation/AppHeader';
import { Reveal, spotlight } from '@/components/motion';
import { DEMO_CASES } from '@/data/demoCases';
import { useGo } from '@/app/useGo';
import { useCaseStore } from '@/stores/caseStore';
import { caseTitle } from '@/stores/caseTitle';
import { syncEstimateCase } from '@/features/xray-to-3d/estimateCase';
import { useEstimateInMemory } from '@/features/xray-to-3d/useEstimateInMemory';

/**
 * Cases: the estimate from this tab's X-ray (with its image), then the synthetic demo cases.
 * No IDs column and no badges — the source is written in words under the name.
 */
export default function CasesPage() {
  const { t } = useTranslation();
  const { go, pending } = useGo();
  const estimate = useEstimateInMemory();
  const current = useCaseStore((s) => s.currentCase);
  // the estimate's name: the one shown in the workspace if it is open, else the default
  const estimateName =
    current?.sourceType === 'xray-estimate'
      ? caseTitle(current, t)
      : estimate?.meta.isSynthetic
        ? t('cases.xraySample.title')
        : t('cases.xrayFile.title', { time: estimate?.meta.loadedAt ? new Date(estimate.meta.loadedAt).toTimeString().slice(0, 5) : '' });

  return (
    <AppPage title={t('pages.cases.title')} lead={t('pages.cases.subtitle')}>
      <section aria-labelledby="cases-xray">
        <h2 id="cases-xray" className="label mb-3">
          {t('pages.cases.estimate.heading')}
        </h2>
        {estimate ? (
          <div className="card jv-pop flex items-center gap-5 p-3.5 max-sm:flex-col max-sm:items-stretch" data-testid="case-row-estimate">
            <div className="relative h-20 w-40 shrink-0 overflow-hidden rounded-[10px] border border-line bg-black max-sm:h-auto max-sm:w-full">
              <img src={estimate.url} alt="" className="h-full w-full object-cover opacity-90" />
              <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[12px] text-fg-2 backdrop-blur-sm">
                <ScanLine size={12} strokeWidth={1.75} aria-hidden />
                {t('ui.cases.estimateBadge')}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-medium text-fg">{estimateName}</div>
              <div className="text-[13px] text-fg-2">{t('pages.cases.estimate.desc', { n: estimate.marked })}</div>
              <div className="text-[12px] text-fg-3">{t('pages.cases.estimate.where')}</div>
            </div>
            <div className="flex shrink-0 gap-2">
              <Link to="/xray" className="btn">
                {t('pages.cases.estimate.edit')}
              </Link>
              <button
                type="button"
                data-testid="cases-open-estimate"
                onClick={() => {
                  syncEstimateCase();
                  void go('/workspace');
                }}
                className="btn btn-primary"
              >
                {pending === '/workspace' && <Loader2 size={14} className="animate-spin" />}
                {t('common.open')}
                <ArrowRight size={14} className="jv-arrow" aria-hidden />
              </button>
            </div>
          </div>
        ) : (
          <div className="card jv-pop relative flex flex-wrap items-center gap-x-6 gap-y-4 overflow-hidden p-5">
            {/* a panoramic strip drawn in light: the empty slot for the X-ray */}
            <svg width="132" height="64" viewBox="0 0 132 64" fill="none" aria-hidden className="shrink-0 max-sm:hidden">
              <rect x="0.5" y="0.5" width="131" height="63" rx="10" stroke="rgba(255,255,255,0.14)" strokeDasharray="4 4" />
              <path d="M14 22c14 22 90 22 104 0" stroke="rgba(140,188,255,0.55)" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M14 42c14-22 90-22 104 0" stroke="rgba(140,188,255,0.3)" strokeWidth="1.5" strokeLinecap="round" />
              {Array.from({ length: 12 }, (_, i) => (
                <rect key={i} x={24 + i * 7.4} y={i < 2 || i > 9 ? 25 : 27} width="4" height="10" rx="2" fill="rgba(241,243,246,0.18)" />
              ))}
            </svg>
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-medium text-fg">{t('ui.cases.emptyTitle')}</div>
              <p className="mt-0.5 text-[13.5px] text-fg-2">{t('pages.cases.estimate.none')}</p>
            </div>
            <Link to="/xray" className="btn btn-primary">
              <ImagePlus size={15} strokeWidth={1.75} aria-hidden />
              {t('pages.cases.estimate.start')}
            </Link>
          </div>
        )}
      </section>

      <section aria-labelledby="cases-demo" className="mt-12">
        <h2 id="cases-demo" className="label mb-3">
          {t('pages.cases.demoHeading')}
        </h2>
        <ul className="grid gap-3">
          {DEMO_CASES.map((c, i) => (
            <Reveal
              as="li"
              key={c.id}
              i={i}
              onPointerMove={spotlight}
              className="card card-interactive group flex items-center gap-4 p-3 max-sm:flex-wrap"
              data-testid={`case-row-${c.id}`}
            >
              <span className="jv-stage relative block h-[72px] w-[108px] shrink-0 overflow-hidden rounded-[10px] border border-line">
                <img
                  src={`/thumbs/${c.id}.jpg`}
                  alt=""
                  loading="lazy"
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[14.5px] font-medium text-fg">{t(c.titleKey)}</span>
                  <span className="rounded-md border border-line px-1.5 text-[12px] leading-5 text-fg-3 max-sm:hidden">{t('ui.cases.demoBadge')}</span>
                </div>
                <div className="mt-0.5 text-[13px] text-fg-3">{t(c.descriptionKey)}</div>
              </div>
              <Link to={`/workspace?case=${c.id}`} data-testid={`cases-open-${c.id}`} className="btn shrink-0 max-sm:w-full">
                {t('common.open')}
                <ArrowRight size={14} className="jv-arrow" aria-hidden />
              </Link>
            </Reveal>
          ))}
        </ul>
        <p className="mt-2.5 text-[12px] text-fg-3">{t('common.syntheticLabel')}</p>
      </section>

      <p className="mt-12 max-w-2xl text-[13px] leading-relaxed text-fg-3">{t('pages.cases.notice')}</p>
    </AppPage>
  );
}
