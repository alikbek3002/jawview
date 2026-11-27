import type { JawEstimateParams, ToothEstimate } from '@/types/xray';
import { FDI_LOWER, FDI_UPPER } from './demoAnatomy';

/** Population template: all 32 teeth present, average proportions. */
export function defaultEstimate(): JawEstimateParams {
  const teeth: Record<number, ToothEstimate> = {};
  for (const fdi of [...FDI_UPPER, ...FDI_LOWER]) {
    teeth[fdi] = { fdi, status: 'present', rootScale: 1, tiltDeg: 0, origin: 'template' };
  }
  return { archWidth: 1, archDepth: 1, boneHeight: 1, teeth };
}

export const ESTIMATE_LIMITS = {
  archWidth: [0.85, 1.15],
  archDepth: [0.85, 1.15],
  boneHeight: [0.7, 1.3],
  rootScale: [0.6, 1.4],
  tiltDeg: [-20, 20],
} as const;
