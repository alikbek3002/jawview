import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Pencil } from 'lucide-react';
import { xraySession } from '@/services/xraySession';
import { useCaseStore } from '@/stores/caseStore';
import { statusCounts } from '@/engines/xray/calibration';

/** Workspace info panel block for 'xray-estimate' cases: source image + params summary. */
export function XrayEstimateInfo() {
  const { t } = useTranslation();
  const entry = useSyncExternalStore(xraySession.subscribe, xraySession.get, xraySession.get);
  const estimate = useCaseStore((s) => s.currentCase?.estimate);
  if (!estimate) return null;
  const counts = statusCounts(estimate);
  return (
    <div className="mt-3 flex flex-col gap-2" data-testid="xray-estimate-info">
      <h3 className="text-[10.5px] font-semibold tracking-wider text-fg-3 uppercase">{t('workspace.xray.title')}</h3>
      {entry ? (
        <img src={entry.url} alt={entry.meta.fileName} className="w-full rounded-sm border border-line" data-testid="xray-info-image" />
      ) : (
        <p className="text-[12px] text-fg-3">{t('workspace.xray.noImage')}</p>
      )}
      <p className="text-[12px] text-fg-2 tabular-nums">{t('workspace.xray.counts', counts)}</p>
      <p className="font-mono text-[11px] text-fg-3 tabular-nums">
        {t('workspace.xray.params', {
          w: estimate.archWidth.toFixed(2),
          d: estimate.archDepth.toFixed(2),
          b: estimate.boneHeight.toFixed(2),
        })}
      </p>
      <p className="text-[12px] leading-snug text-warn">{t('workspace.xray.notice')}</p>
      <Link to="/xray" className="flex h-7 w-fit items-center gap-1.5 rounded-sm border border-line px-2 text-[12px] text-fg hover:bg-panel-hover">
        <Pencil size={12} />
        {t('workspace.xray.edit')}
      </Link>
    </div>
  );
}
