import type { TFunction } from 'i18next';
import type { AnatomyObject } from '@/types/anatomy';
import { DEMO_CASES } from '@/data/demoCases';
import { useCaseStore } from '@/stores/caseStore';

/** Display name: translated for demo objects, raw for imported meshes. */
export function objectName(o: AnatomyObject, t: TFunction): string {
  const n = o.nameIsKey ? t(o.name) : o.name;
  // an implant is not a "molar" any more; a crowned tooth still is, with a crown
  if (o.toothStatus === 'implant') return t('xray.status.implant');
  if (o.toothStatus === 'crown') return `${n} · ${t('xray.status.crown').toLowerCase()}`;
  return n;
}

/** Name with FDI prefix for teeth, e.g. "36 Molar". */
export function objectLabel(o: AnatomyObject, t: TFunction): string {
  const n = objectName(o, t);
  return o.fdiNumber ? `${o.fdiNumber} ${n}` : n;
}

/** Restore the visibility the current case had when it was opened. */
export function resetVisibility() {
  const s = useCaseStore.getState();
  const c = s.currentCase;
  if (!c) return;
  s.showAll();
  if (c.isDemo) {
    const def = DEMO_CASES.find((d) => d.id === c.id);
    def?.hidden.forEach((id) => useCaseStore.getState().setVisibility(id, false));
  }
}
