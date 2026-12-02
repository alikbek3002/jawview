import { useSyncExternalStore } from 'react';
import { xraySession } from '@/services/xraySession';
import { useXrayEditor } from './xrayEditorStore';
import { statusCounts } from '@/engines/xray/calibration';

/** Reactive view of the estimate this tab holds in memory (X-ray + annotation), or null. */
export function useEstimateInMemory() {
  const entry = useSyncExternalStore(xraySession.subscribe, xraySession.get, xraySession.get);
  const version = useXrayEditor((s) => s.sessionVersion);
  const step = useXrayEditor((s) => s.step);
  const params = useXrayEditor((s) => s.params);
  if (!entry || version !== entry.version || step === 'load') return null;
  const c = statusCounts(params);
  return { meta: entry.meta, url: entry.url, marked: c.missing + c.implant + c.crown };
}
