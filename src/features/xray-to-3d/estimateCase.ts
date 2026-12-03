import { xraySession } from '@/services/xraySession';
import { useCaseStore } from '@/stores/caseStore';
import { useXrayEditor } from './xrayEditorStore';

/**
 * Bridge between the X-ray editor (annotation, in memory) and the shared case store.
 * The estimated case can always be rebuilt from the editor params + the in-memory image,
 * so it survives opening a demo case in between (Cases page → "Open").
 */

/** xraySession version the current 3D case was created for */
let caseForVersion = -1;
/** name the doctor gave the estimate (in memory, per image) */
let customTitle: { version: number; title: string } | null = null;

/** Rename the estimated case; the name survives re-opening the estimate from Cases. */
export function renameEstimate(title: string) {
  const entry = xraySession.get();
  const v = title.trim();
  if (!entry || !v) return;
  customTitle = { version: entry.version, title: v };
  const cs = useCaseStore.getState();
  if (cs.currentCase?.sourceType === 'xray-estimate') cs.renameCase(v);
}

/** Open (or refresh) the estimated case in the shared case store. Returns false without an image. */
export function syncEstimateCase(): boolean {
  const entry = xraySession.get();
  if (!entry) return false;
  const ed = useXrayEditor.getState();
  const cs = useCaseStore.getState();
  if (cs.currentCase?.sourceType === 'xray-estimate' && caseForVersion === entry.version) cs.updateEstimate(ed.params);
  else {
    cs.loadEstimatedCase(ed.params, entry.meta, customTitle?.version === entry.version ? customTitle.title : null);
    caseForVersion = entry.version;
  }
  return true;
}

/** True while this tab holds an X-ray whose estimate can be (re)opened. */
export function hasEstimateInMemory(): boolean {
  const entry = xraySession.get();
  const ed = useXrayEditor.getState();
  return !!entry && ed.sessionVersion === entry.version && ed.step !== 'load';
}

/** FDI → anatomy object id of the tooth to focus; a missing tooth falls back to its nearest neighbour. */
export function focusTargetFor(fdi: number): string | null {
  const objs = useCaseStore.getState().currentCase?.anatomyObjects ?? [];
  const ids = new Set(objs.map((o) => o.id));
  if (ids.has(`tooth-${fdi}`)) return `tooth-${fdi}`;
  const q = Math.floor(fdi / 10);
  const pos = fdi % 10;
  for (let d = 1; d < 8; d++) {
    for (const p of [pos - d, pos + d]) {
      if (p >= 1 && p <= 8 && ids.has(`tooth-${q * 10 + p}`)) return `tooth-${q * 10 + p}`;
    }
  }
  return null;
}
