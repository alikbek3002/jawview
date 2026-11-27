import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { FDI_LOWER, FDI_UPPER } from '@/data/demoAnatomy';
import { useCaseStore, isEffectivelyVisible } from '@/stores/caseStore';
import type { AnatomyObject } from '@/types/anatomy';

/**
 * FDI adult chart. Only teeth that exist in the model with a reliable FDI
 * number (synthetic demo) are clickable. Imported meshes are never mapped.
 */
export function DentalChart() {
  const { t } = useTranslation();
  const objects = useCaseStore((s) => s.currentCase?.anatomyObjects ?? null);
  const selectedId = useCaseStore((s) => s.selectedObjectId);
  const select = useCaseStore((s) => s.select);
  const hover = useCaseStore((s) => s.hover);
  const isXray = useCaseStore((s) => s.currentCase?.sourceType === 'xray-estimate');

  const byFdi = useMemo(() => {
    const m = new Map<number, AnatomyObject>();
    for (const o of objects ?? []) if (o.type === 'tooth' && o.fdiNumber) m.set(o.fdiNumber, o);
    return m;
  }, [objects]);

  const mapped = byFdi.size > 0;

  const cell = (fdi: number) => {
    const o = byFdi.get(fdi);
    const selected = !!o && o.id === selectedId;
    const visible = !!o && isEffectivelyVisible(objects ?? [], o.id);
    return (
      <button
        key={fdi}
        type="button"
        data-testid={`chart-tooth-${fdi}`}
        disabled={!o}
        aria-pressed={selected}
        aria-label={t('workspace.chart.toothLabel', { fdi })}
        title={t('workspace.chart.toothLabel', { fdi })}
        onClick={() => o && select(o.id)}
        onMouseEnter={() => o && hover(o.id)}
        onMouseLeave={() => o && hover(null)}
        className={`h-[22px] min-w-0 rounded-[3px] border p-0 text-[10px] leading-none tabular-nums transition-colors ${
          selected
            ? 'border-accent bg-accent/20 text-fg'
            : !o
              ? 'cursor-not-allowed border-line/50 text-fg-3/40'
              : visible
                ? 'border-line text-fg-2 hover:border-fg-3 hover:text-fg'
                : 'border-line/60 text-fg-3/60 hover:text-fg-2'
        }`}
      >
        {fdi}
      </button>
    );
  };

  const arch = (label: string, list: number[]) => (
    <div className="flex flex-col gap-0.5">
      <span className="text-[10px] tracking-wider text-fg-3 uppercase">{label}</span>
      <div className="grid grid-cols-[repeat(8,minmax(0,1fr))_5px_repeat(8,minmax(0,1fr))] gap-[2px]">
        {list.slice(0, 8).map(cell)}
        <span className="mx-auto h-full w-px bg-line" aria-hidden />
        {list.slice(8).map(cell)}
      </div>
    </div>
  );

  return (
    <section className="px-3 py-3" data-testid="dental-chart" aria-label={t('workspace.chart.title')}>
      <h3 className="mb-2 text-[10.5px] font-semibold tracking-wider text-fg-3 uppercase">{t('workspace.chart.title')}</h3>
      {!mapped && (
        <p className="mb-2 rounded-sm border border-line px-2 py-1.5 text-[12px] text-fg-2" data-testid="chart-unmapped">
          {t('workspace.chart.unmapped')}
        </p>
      )}
      <div className="flex flex-col gap-1">
        {arch(t('workspace.chart.upper'), FDI_UPPER)}
        <div className="my-0.5 h-px bg-line" aria-hidden />
        {arch(t('workspace.chart.lower'), FDI_LOWER)}
      </div>
      <p className="mt-2 text-[11px] text-fg-3" data-testid="chart-note">
        {isXray ? t('workspace.chart.noteXray') : t('workspace.chart.note')}
      </p>
    </section>
  );
}

export default DentalChart;
