import { create } from 'zustand';
import type { AnatomyObject, SegmentationJob } from '@/types/anatomy';
import { DemoSegmentationProvider } from '@/engines/segmentation';
import { useCaseStore } from '@/stores/caseStore';
import { BONE_COLOR, TOOTH_COLOR, toothKind } from '@/data/demoAnatomy';

/**
 * AI Studio job state. The demo provider only simulates steps; the visual
 * "reveal" below re-colors / re-shows objects that already exist in the
 * synthetic demo anatomy. No inference anywhere.
 */

/** Muted per-group colors used during the reveal */
export const REVEAL_COLORS = {
  'upper-jaw': '#b9a98f',
  'lower-jaw': '#a6987f',
  incisor: '#8fb7c9',
  canine: '#a9c48f',
  premolar: '#c9b48f',
  molar: '#b99ac4',
  neutral: '#9aa3ab',
} as const;

function groupOf(o: AnatomyObject): keyof typeof REVEAL_COLORS | null {
  if (o.type === 'jaw') return o.id === 'upper-jaw' ? 'upper-jaw' : 'lower-jaw';
  if (o.type === 'tooth' && o.fdiNumber) {
    const k = toothKind(o.fdiNumber);
    return k === 'incisor-central' || k === 'incisor-lateral' ? 'incisor' : k;
  }
  return null;
}

let provider: DemoSegmentationProvider | null = null;

interface SegState {
  job: SegmentationJob | null;
  run: () => void;
  cancel: () => void;
  restoreColors: () => void;
}

function applyStep(stepKey: string | null) {
  const cs = useCaseStore.getState();
  const objs = cs.currentCase?.anatomyObjects ?? [];
  const all = objs.map((o) => o.id);
  switch (stepKey) {
    case 'ai.steps.loading':
      // general model: bones only, neutral
      cs.setVisibleSet(objs.filter((o) => o.type === 'jaw').map((o) => o.id));
      for (const o of objs) if (o.type === 'jaw') cs.setColor(o.id, REVEAL_COLORS.neutral);
      break;
    case 'ai.steps.preparing':
      // all teeth appear as one undifferentiated neutral mass
      cs.setVisibleSet(all);
      for (const o of objs) if (o.type === 'tooth-group') cs.setColor(o.id, REVEAL_COLORS.neutral);
      break;
    case 'ai.steps.revealing':
      for (const o of objs) {
        const g = groupOf(o);
        if (g) cs.setColor(o.id, REVEAL_COLORS[g]);
      }
      break;
    case 'ai.steps.completed':
      cs.showAll();
      break;
  }
}

export function restoreDemoColors() {
  const cs = useCaseStore.getState();
  if (!cs.currentCase?.isDemo) return;
  for (const o of cs.currentCase.anatomyObjects) {
    if (o.type === 'jaw') cs.setColor(o.id, BONE_COLOR);
    if (o.type === 'tooth-group') cs.setColor(o.id, TOOTH_COLOR);
  }
}

export const useSegmentationStore = create<SegState>((set) => ({
  job: null,
  run: () => {
    const c = useCaseStore.getState().currentCase;
    if (!c) return;
    provider?.cancel();
    provider = new DemoSegmentationProvider();
    let input;
    try {
      input = provider.prepareInput(c);
    } catch (e) {
      set({ job: { ...provider.getProgress(), status: 'error', error: e instanceof Error ? e.message : String(e) } });
      return;
    }
    restoreDemoColors();
    void provider.runSegmentation(input, (job) => {
      set({ job });
      // Case switched underneath the job: never touch the new case.
      if (useCaseStore.getState().currentCase?.id !== c.id) return;
      if (job.status === 'cancelled') {
        restoreDemoColors();
        useCaseStore.getState().showAll();
      } else {
        applyStep(job.stepKey);
      }
    });
  },
  cancel: () => provider?.cancel(),
  restoreColors: () => {
    restoreDemoColors();
    set({ job: null });
  },
}));
