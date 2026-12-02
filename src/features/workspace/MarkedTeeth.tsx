import { useTranslation } from 'react-i18next';
import { useUiStore } from '@/stores/uiStore';
import { STATUS_SWATCH } from '@/features/xray-to-3d/StatusLegend';
import { showChange, type EstimateChange } from './changes';
import { useEstimateChanges } from './Viewport';

const GROUPS: EstimateChange['status'][] = ['implant', 'crown', 'missing'];

/**
 * "Marked on the X-ray": the estimate's teeth grouped by status. A tooth number turns the
 * camera to it in 3D (with the changes highlighted), so implants and gaps are easy to find.
 */
export function MarkedTeeth() {
  const { t } = useTranslation();
  const changes = useEstimateChanges();
  const setChangeIndex = useUiStore((s) => s.setChangeIndex);

  return (
    <section className="border-t border-line px-3 pt-3 pb-4" data-testid="marked-teeth" aria-labelledby="marked-teeth-title">
      <h3 id="marked-teeth-title" className="label mb-2">
        {t('workspace.marked.title')}
      </h3>
      {changes.length === 0 ? (
        <p className="text-[13px] text-fg-3">{t('workspace.marked.none')}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {GROUPS.map((st) => {
            const list = changes.filter((c) => c.status === st);
            if (!list.length) return null;
            return (
              <li key={st} className="grid grid-cols-[110px_1fr] items-start gap-2 text-[13px]" data-testid={`marked-${st}`}>
                <span className="flex h-7 items-center gap-2 text-fg-2">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-[2px] ${STATUS_SWATCH[st]}`} aria-hidden />
                  {t(`workspace.marked.${st}`)}
                </span>
                <span className="flex flex-wrap gap-1">
                  {list.map((c) => (
                    <button
                      key={c.fdi}
                      type="button"
                      data-testid={`marked-tooth-${c.fdi}`}
                      onClick={() => {
                        setChangeIndex(changes.indexOf(c));
                        showChange(c);
                      }}
                      title={t('workspace.marked.show', { fdi: c.fdi })}
                      className="btn btn-sm h-7 min-w-9 px-2 tabular-nums"
                    >
                      {c.fdi}
                    </button>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-2 text-[12px] text-fg-3">{t('workspace.marked.hint')}</p>
    </section>
  );
}
