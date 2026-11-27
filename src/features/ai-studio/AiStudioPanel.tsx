import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FlaskConical, Play, Square, RotateCcw, Info } from 'lucide-react';
import { useCaseStore } from '@/stores/caseStore';
import { DEMO_STEPS } from '@/engines/segmentation';
import { REVEAL_COLORS, useSegmentationStore } from './segmentationStore';

/** Rendered inside the workspace right sidebar (~288px wide). */
const SECTIONS = [
  { key: 'segmentation', status: 'demo' },
  { key: 'toothId', status: 'demo' },
  { key: 'bone', status: 'demo' },
  { key: 'quality', status: 'planned' },
  { key: 'edge', status: 'planned' },
] as const;

const LEGEND: Array<keyof typeof REVEAL_COLORS> = ['upper-jaw', 'lower-jaw', 'incisor', 'canine', 'premolar', 'molar'];

export function AiStudioPanel() {
  const { t } = useTranslation();
  const isDemo = useCaseStore((s) => s.currentCase?.isDemo ?? false);
  const caseId = useCaseStore((s) => s.currentCase?.id ?? null);
  const { job, run, cancel, restoreColors } = useSegmentationStore();
  const running = job?.status === 'preparing' || job?.status === 'running';

  // Stop a running demo if the case changes underneath it (not on tab switch).
  const prevCase = useRef(caseId);
  useEffect(() => {
    if (prevCase.current !== caseId) {
      useSegmentationStore.getState().cancel();
      prevCase.current = caseId;
    }
  }, [caseId]);

  const stepIndex = job?.stepKey ? DEMO_STEPS.indexOf(job.stepKey as (typeof DEMO_STEPS)[number]) : -1;

  return (
    <div className="jv-scroll flex flex-col gap-3 overflow-y-auto p-3 text-[13px]" data-testid="ai-studio">
      <div className="flex items-start gap-2 rounded-md border border-warn/40 bg-warn/10 p-2.5 text-[12px] leading-snug text-warn" data-testid="ai-demo-label">
        <FlaskConical size={14} className="mt-0.5 shrink-0" aria-hidden />
        <span>{t('ai.demoLabel')}</span>
      </div>

      <ul className="divide-y divide-line rounded-md border border-line">
        {SECTIONS.map((s) => (
          <li key={s.key} className="flex items-start justify-between gap-2 px-2.5 py-2">
            <div className="min-w-0">
              <div className="font-medium text-fg">{t(`ai.sections.${s.key}.title`)}</div>
              <div className="text-[11.5px] leading-snug text-fg-3">{t(`ai.sections.${s.key}.desc`)}</div>
            </div>
            <span
              className={`shrink-0 rounded-sm border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                s.status === 'demo' ? 'border-accent/40 text-accent' : 'border-line text-fg-3'
              }`}
            >
              {t(`ai.status.${s.status}`)}
            </span>
          </li>
        ))}
      </ul>

      {isDemo ? (
        <div className="flex flex-col gap-2">
          {!running ? (
            <button
              type="button"
              data-testid="ai-run"
              onClick={run}
              className="flex items-center justify-center gap-2 rounded-md bg-accent px-3 py-2 font-medium text-bg transition-opacity hover:opacity-90"
            >
              <Play size={14} aria-hidden />
              {t('ai.run')}
            </button>
          ) : (
            <button
              type="button"
              data-testid="ai-cancel"
              onClick={cancel}
              className="flex items-center justify-center gap-2 rounded-md border border-line px-3 py-2 font-medium text-fg hover:bg-panel-hover"
            >
              <Square size={13} aria-hidden />
              {t('common.cancel')}
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            data-testid="ai-run"
            disabled
            className="flex cursor-not-allowed items-center justify-center gap-2 rounded-md border border-line px-3 py-2 font-medium text-fg-3"
          >
            <Play size={14} aria-hidden />
            {t('ai.run')}
          </button>
          <p className="flex gap-1.5 text-[12px] leading-snug text-fg-2">
            <Info size={13} className="mt-0.5 shrink-0" aria-hidden />
            {t('ai.unavailableImported')}
          </p>
        </div>
      )}

      <div className="rounded-md border border-line p-2.5" data-testid="ai-status" aria-live="polite">
        <div className="mb-1.5 flex items-center justify-between text-[11px] uppercase tracking-wide text-fg-3">
          <span>{t('ai.progress')}</span>
          <span>{t(`ai.jobStatus.${job?.status ?? 'idle'}`)}</span>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-line">
          <div className="h-full bg-accent transition-[width] duration-500" style={{ width: `${Math.round((job?.progress ?? 0) * 100)}%` }} />
        </div>
        <ol className="mt-2 space-y-1">
          {DEMO_STEPS.map((k, i) => {
            const done = job?.status === 'completed' || (stepIndex > i && job?.status !== 'cancelled');
            const active = running && stepIndex === i;
            return (
              <li key={k} className={`flex items-center gap-2 text-[12px] ${active ? 'text-fg' : done ? 'text-fg-2' : 'text-fg-3'}`}>
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${active ? 'animate-pulse bg-accent' : done ? 'bg-accent/60' : 'bg-line'}`}
                  aria-hidden
                />
                {t(k)}
              </li>
            );
          })}
        </ol>
        {job?.status === 'error' && <p className="mt-2 text-[12px] text-error">{t('ai.unavailableImported')}</p>}
      </div>

      {(running || job?.status === 'completed') && (
        <div className="rounded-md border border-line p-2.5">
          <div className="mb-1.5 text-[11px] uppercase tracking-wide text-fg-3">{t('ai.legend')}</div>
          <ul className="grid grid-cols-2 gap-x-2 gap-y-1">
            {LEGEND.map((g) => (
              <li key={g} className="flex items-center gap-1.5 text-[12px] text-fg-2">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: REVEAL_COLORS[g] }} aria-hidden />
                {t(`ai.groups.${g}`)}
              </li>
            ))}
          </ul>
          {job?.status === 'completed' && (
            <button
              type="button"
              onClick={restoreColors}
              className="mt-2 flex items-center gap-1.5 text-[12px] text-fg-2 hover:text-fg"
            >
              <RotateCcw size={12} aria-hidden />
              {t('ai.restoreColors')}
            </button>
          )}
        </div>
      )}

      <p className="text-[11px] leading-snug text-fg-3">{t('ai.footnote')}</p>
    </div>
  );
}

export default AiStudioPanel;
