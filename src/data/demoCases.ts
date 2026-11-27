/**
 * Demo cases. Synthetic identifiers only — no real patients, no medical histories.
 * Each case is a different *view preset* of the same synthetic anatomy.
 */
export interface DemoCaseDef {
  id: string;
  titleKey: string;
  descriptionKey: string;
  /** Object ids hidden on open. Empty = everything visible. */
  hidden: string[];
  /** Optional object selected on open */
  selected?: string;
  cameraPreset: 'iso' | 'front' | 'top';
}

export const DEMO_CASES: DemoCaseDef[] = [
  { id: 'JV-DEMO-001', titleKey: 'cases.full.title', descriptionKey: 'cases.full.desc', hidden: [], cameraPreset: 'iso' },
  { id: 'JV-DEMO-002', titleKey: 'cases.mandible.title', descriptionKey: 'cases.mandible.desc', hidden: ['upper-jaw', 'upper-teeth'], cameraPreset: 'front' },
  { id: 'JV-DEMO-003', titleKey: 'cases.teeth.title', descriptionKey: 'cases.teeth.desc', hidden: ['upper-jaw', 'lower-jaw'], selected: 'tooth-36', cameraPreset: 'top' },
];

export const DEFAULT_CASE_ID = 'JV-DEMO-001';
