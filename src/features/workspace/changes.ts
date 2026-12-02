import type { JawEstimateParams, ToothStatus } from '@/types/xray';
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
