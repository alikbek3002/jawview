import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import { AppPage } from '@/components/navigation/AppHeader';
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
        <h2 id="cases-xray" className="label mb-2">
          {t('pages.cases.estimate.heading')}
        </h2>
        {estimate ? (
          <div className="card flex items-center gap-4 p-3 max-sm:flex-col max-sm:items-stretch" data-testid="case-row-estimate">
            <img src={estimate.url} alt="" className="h-16 w-32 shrink-0 rounded-md border border-line bg-bg-2 object-cover max-sm:h-auto max-sm:w-full" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-medium text-fg">{estimateName}</div>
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
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border border-dashed border-line-strong p-4">
            <p className="min-w-0 flex-1 text-[14px] text-fg-2">{t('pages.cases.estimate.none')}</p>
            <Link to="/xray" className="btn btn-primary">
              {t('pages.cases.estimate.start')}
            </Link>
          </div>
        )}
      </section>

      <section aria-labelledby="cases-demo" className="mt-10">
        <h2 id="cases-demo" className="label mb-2">
          {t('pages.cases.demoHeading')}
        </h2>
        <ul className="divide-y divide-line border-y border-line">
          {DEMO_CASES.map((c) => (
            <li key={c.id} className="flex items-center gap-4 py-3" data-testid={`case-row-${c.id}`}>
              <div className="min-w-0 flex-1">
                <div className="text-[14px] text-fg">{t(c.titleKey)}</div>
                <div className="text-[13px] text-fg-3">{t(c.descriptionKey)}</div>
              </div>
              <Link to={`/workspace?case=${c.id}`} data-testid={`cases-open-${c.id}`} className="btn shrink-0">
                {t('common.open')}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[12px] text-fg-3">{t('common.syntheticLabel')}</p>
      </section>

      <p className="mt-10 max-w-2xl text-[13px] text-fg-3">{t('pages.cases.notice')}</p>
    </AppPage>
  );
}
