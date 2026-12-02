import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2, ShieldCheck } from 'lucide-react';
import { AppPage } from '@/components/navigation/AppHeader';
import { DEMO_CASES } from '@/data/demoCases';
import { buildDemoAnatomy } from '@/data/demoAnatomy';
import { useGo } from '@/app/useGo';
import { syncEstimateCase } from '@/features/xray-to-3d/estimateCase';
import { useEstimateInMemory } from '@/features/xray-to-3d/useEstimateInMemory';

const TOTAL = buildDemoAnatomy();

/** Visible object count on open (an object hidden means its subtree is hidden too). */
function objectCount(hidden: string[]): number {
  const hiddenSet = new Set(hidden);
  return TOTAL.filter((o) => !hiddenSet.has(o.id) && !(o.parentId && hiddenSet.has(o.parentId))).length;
}

export default function CasesPage() {
  const { t } = useTranslation();
  const { go, pending } = useGo();
  const estimate = useEstimateInMemory();
  const openBtn = 'rounded-md border border-line px-3 py-1.5 text-[12.5px] text-fg hover:border-accent/60 hover:text-accent';

  return (
    <AppPage>
      <h1 className="text-[22px] font-semibold tracking-tight text-fg">{t('pages.cases.title')}</h1>
      <p className="mt-1 text-fg-2">{t('pages.cases.subtitle')}</p>

      <div className="mt-6 overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead className="border-b border-line bg-bg-2 text-[11px] tracking-wide text-fg-3 uppercase">
            <tr>
              <th className="px-4 py-2 font-medium">{t('pages.cases.cols.id')}</th>
              <th className="px-4 py-2 font-medium">{t('pages.cases.cols.title')}</th>
              <th className="px-4 py-2 font-medium">{t('pages.cases.cols.source')}</th>
              <th className="px-4 py-2 text-right font-medium">{t('pages.cases.cols.objects')}</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {estimate && (
              <tr className="bg-accent/5 hover:bg-panel/60" data-testid="case-row-estimate">
                <td className="px-4 py-3 font-mono text-[12px] text-fg-2">{t('pages.cases.estimate.id')}</td>
                <td className="px-4 py-3">
                  <div className="font-medium text-fg">
                    {estimate.meta.isSynthetic ? t('cases.xraySample.title') : estimate.meta.fileName}
                  </div>
                  <div className="text-[12.5px] text-fg-2">{t('pages.cases.estimate.desc', { n: estimate.marked })}</div>
                </td>
                <td className="px-4 py-3 text-warn">{t('workspace.badge.xray')}</td>
                <td className="px-4 py-3 text-right font-mono text-fg-3">—</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    data-testid="cases-open-estimate"
                    onClick={() => {
                      syncEstimateCase();
                      void go('/workspace');
                    }}
                    className={`${openBtn} inline-flex items-center gap-1.5`}
                  >
                    {pending === '/workspace' && <Loader2 size={12} className="animate-spin" />}
                    {t('common.open')}
                  </button>
                </td>
              </tr>
            )}
            {DEMO_CASES.map((c) => (
              <tr key={c.id} className="hover:bg-panel/60" data-testid={`case-row-${c.id}`}>
                <td className="px-4 py-3 font-mono text-[12px] text-fg-2">{c.id}</td>
                <td className="px-4 py-3">
                  <div className="font-medium text-fg">{t(c.titleKey)}</div>
                  <div className="text-[12.5px] text-fg-2">{t(c.descriptionKey)}</div>
                </td>
                <td className="px-4 py-3 text-fg-2">{t('pages.cases.synthetic')}</td>
                <td className="px-4 py-3 text-right font-mono text-fg">{objectCount(c.hidden)}</td>
                <td className="px-4 py-3 text-right">
                  <Link to={`/workspace?case=${c.id}`} data-testid={`cases-open-${c.id}`} className={openBtn}>
                    {t('common.open')}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!estimate && (
        <p className="mt-3 text-[12.5px] text-fg-3">
          {t('pages.cases.estimate.none')}{' '}
          <Link to="/xray" className="text-accent hover:underline">
            {t('pages.cases.estimate.start')}
          </Link>
        </p>
      )}

      <p className="mt-4 flex max-w-2xl items-start gap-2 text-[13px] text-fg-2">
        <ShieldCheck size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden />
        {t('pages.cases.notice')}
      </p>
    </AppPage>
  );
}
