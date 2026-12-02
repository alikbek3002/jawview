import { useMemo } from 'react';
import type { JawEstimateParams, ToothStatus } from '@/types/xray';
import { useUiStore } from '@/stores/uiStore';
import { useCaseStore } from '@/stores/caseStore';
import { useViewerStore } from '@/stores/viewerStore';

/** One thing the X-ray annotation changed against the template. */
export interface EstimateChange {
  fdi: number;
  status: Exclude<ToothStatus, 'present'>;
}

const ORDER: EstimateChange['status'][] = ['implant', 'crown', 'missing'];

/** Changes in a stable order: implants, crowns, missing teeth; each by FDI. */
export function estimateChanges(estimate: JawEstimateParams | undefined): EstimateChange[] {
  if (!estimate) return [];
  const out: EstimateChange[] = [];
  for (const st of ORDER) {
    const fdis = Object.values(estimate.teeth)
      .filter((x) => x.status === st)
      .map((x) => x.fdi)
      .sort((a, b) => a - b);
    for (const fdi of fdis) out.push({ fdi, status: st });
  }
  return out;
}

/** Scene object to turn the camera to: the tooth itself, or the gap marker of a missing tooth. */
export function changeTarget(c: EstimateChange): string {
  return c.status === 'missing' ? `gap-${c.fdi}` : `tooth-${c.fdi}`;
}

/**
 * Show one change: highlight on, the tooth selected (a missing one has no mesh to select),
 * the camera turned to it.
 */
export function showChange(c: EstimateChange) {
  const vs = useViewerStore.getState();
  if (!vs.highlightChanges) vs.setHighlightChanges(true);
  const cs = useCaseStore.getState();
  const id = `tooth-${c.fdi}`;
  const exists = cs.currentCase?.anatomyObjects.some((o) => o.id === id);
  // make sure the arch is visible, otherwise there is nothing to look at
  const jawId = c.fdi < 30 ? 'upper-jaw' : 'lower-jaw';
  const jaw = cs.currentCase?.anatomyObjects.find((o) => o.id === jawId);
  if (jaw && !jaw.visibility) cs.setVisibility(jawId, true);
  cs.select(exists ? id : null);
  useViewerStore.getState().requestFocus(changeTarget(c));
}

/** Changes of the current estimate (empty for other cases). */
export function useEstimateChanges(): EstimateChange[] {
  const estimate = useCaseStore((s) => (s.currentCase?.sourceType === 'xray-estimate' ? s.currentCase.estimate : undefined));
  return useMemo(() => estimateChanges(estimate), [estimate]);
}

/** Step through the changes (wraps around); the first call starts at the first change. */
export function stepChange(delta: number) {
  const c = useCaseStore.getState().currentCase;
  const list = estimateChanges(c?.sourceType === 'xray-estimate' ? c.estimate : undefined);
  if (!list.length) return;
  const ui = useUiStore.getState();
  const vs = useViewerStore.getState();
  const next = vs.highlightChanges ? (ui.changeIndex + delta + list.length) % list.length : 0;
  ui.setChangeIndex(next);
  showChange(list[next]);
}
