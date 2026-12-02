import type { AnatomyObject, Arch } from '@/types/anatomy';

/**
 * Synthetic demonstration anatomy — NOT patient data.
 * Procedurally generated geometry (see engines/geometry/syntheticJaw.ts).
 * FDI numbers are valid here because we generate each tooth ourselves.
 */

export const BONE_COLOR = '#dfccb2';
export const TOOTH_COLOR = '#f4eee2';

/** Permanent adult dentition, FDI order as displayed on the chart */
export const FDI_UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const FDI_LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

export type ToothKind = 'incisor-central' | 'incisor-lateral' | 'canine' | 'premolar' | 'molar';

export function toothKind(fdi: number): ToothKind {
  const pos = fdi % 10;
  if (pos === 1) return 'incisor-central';
  if (pos === 2) return 'incisor-lateral';
  if (pos === 3) return 'canine';
  if (pos <= 5) return 'premolar';
  return 'molar';
}

export function toothArch(fdi: number): Arch {
  const q = Math.floor(fdi / 10);
  return q === 1 || q === 2 ? 'upper' : 'lower';
}

export const toothId = (fdi: number) => `tooth-${fdi}`;

const base = {
  source: 'synthetic-demo' as const,
  isSynthetic: true,
  visibility: true,
  opacity: 1,
  nameIsKey: true,
};

export function buildDemoAnatomy(): AnatomyObject[] {
  const objs: AnatomyObject[] = [
    { ...base, id: 'upper-jaw', name: 'anatomy.upperJaw', type: 'jaw', meshReference: 'upper-jaw', parentId: null, color: BONE_COLOR, arch: 'upper' },
    { ...base, id: 'lower-jaw', name: 'anatomy.lowerJaw', type: 'jaw', meshReference: 'lower-jaw', parentId: null, color: BONE_COLOR, arch: 'lower' },
    { ...base, id: 'upper-teeth', name: 'anatomy.upperTeeth', type: 'tooth-group', meshReference: 'upper-teeth', parentId: null, color: TOOTH_COLOR, arch: 'upper' },
    { ...base, id: 'lower-teeth', name: 'anatomy.lowerTeeth', type: 'tooth-group', meshReference: 'lower-teeth', parentId: null, color: TOOTH_COLOR, arch: 'lower' },
  ];
  for (const fdi of [...FDI_UPPER, ...FDI_LOWER]) {
    const arch = toothArch(fdi);
    objs.push({
      ...base,
      id: toothId(fdi),
      name: `anatomy.tooth.${toothKind(fdi)}`,
      type: 'tooth',
      meshReference: toothId(fdi),
      parentId: arch === 'upper' ? 'upper-teeth' : 'lower-teeth',
      color: TOOTH_COLOR,
      fdiNumber: fdi,
      arch,
    });
  }
  return objs;
}
