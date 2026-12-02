import { useTranslation } from 'react-i18next';
import type { ToothStatus } from '@/types/xray';

/** Swatch of a tooth status: the same colours on the X-ray, the chart and in 3D. */
export const STATUS_SWATCH: Record<ToothStatus, string> = {
  present: 'border border-fg-3 bg-transparent',
  missing: 'border border-dashed border-missing bg-missing/25',
  implant: 'bg-implant',
  crown: 'bg-crown',
};

/** Legend of the marked statuses ("present" needs no legend: it is everything else). */
export function StatusLegend({ className = '', withPresent = false }: { className?: string; withPresent?: boolean }) {
  const { t } = useTranslation();
  const list: ToothStatus[] = withPresent ? ['present', 'missing', 'implant', 'crown'] : ['missing', 'implant', 'crown'];
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-fg-2 ${className}`}>
      {list.map((s) => (
        <span key={s} className="flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 rounded-[2px] ${STATUS_SWATCH[s]}`} aria-hidden />
          {t(`xray.status.${s}`)}
        </span>
      ))}
    </div>
  );
}
