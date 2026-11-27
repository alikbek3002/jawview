import type { JawEstimateParams, PanoramicCalibration, ToothStatus } from '@/types/xray';
import { FDI_LOWER, FDI_UPPER, toothKind } from '@/data/demoAnatomy';

/**
 * Pure geometry of the panoramic annotation grid.
 * Coordinates are normalised image coords (0..1). On a panoramic radiograph the
 * image left is the patient's right, so the upper row reads 18…11 | 21…28 and the
 * lower row 48…41 | 31…38 from left to right.
 */

export const TOOTH_STATUSES: ToothStatus[] = ['present', 'missing', 'implant', 'crown'];

export function nextStatus(s: ToothStatus): ToothStatus {
  return TOOTH_STATUSES[(TOOTH_STATUSES.indexOf(s) + 1) % TOOTH_STATUSES.length];
}

export const DEFAULT_CALIBRATION: PanoramicCalibration = {
  left: 0.15,
  right: 0.85,
  occlusalY: 0.5,
  upperApexY: 0.24,
  lowerApexY: 0.78,
};

/** Relative mesiodistal widths as they appear on a panoramic image (approximate). */
function widthWeight(fdi: number): number {
  switch (toothKind(fdi)) {
    case 'molar':
      return 1.3;
    case 'premolar':
    case 'canine':
      return 0.95;
    case 'incisor-lateral':
      return 0.8;
    default:
      return 0.85;
  }
}

export interface CellRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Rectangle of the annotation cell of a tooth, in normalised image coords. */
export function toothCell(calib: PanoramicCalibration, fdi: number): CellRect | null {
  const upperIdx = FDI_UPPER.indexOf(fdi);
  const row = upperIdx >= 0 ? FDI_UPPER : FDI_LOWER;
  const idx = upperIdx >= 0 ? upperIdx : FDI_LOWER.indexOf(fdi);
  if (idx < 0) return null;
  const total = row.reduce((s, f) => s + widthWeight(f), 0);
  const before = row.slice(0, idx).reduce((s, f) => s + widthWeight(f), 0);
  const span = calib.right - calib.left;
  const x = calib.left + (before / total) * span;
  const w = (widthWeight(fdi) / total) * span;
  return upperIdx >= 0
    ? { x, y: calib.upperApexY, w, h: calib.occlusalY - calib.upperApexY }
    : { x, y: calib.occlusalY, w, h: calib.lowerApexY - calib.occlusalY };
}

/** Which tooth cell contains the point (normalised coords), or null. */
export function fdiAt(calib: PanoramicCalibration, x: number, y: number): number | null {
  for (const fdi of [...FDI_UPPER, ...FDI_LOWER]) {
    const c = toothCell(calib, fdi);
    if (c && x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h) return fdi;
  }
  return null;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Keeps guides ordered and inside the image after a drag. */
export function normalizeCalibration(c: PanoramicCalibration): PanoramicCalibration {
  const left = clamp(c.left, 0, 0.8);
  const right = clamp(c.right, left + 0.2, 1);
  const occlusalY = clamp(c.occlusalY, 0.1, 0.9);
  const upperApexY = clamp(c.upperApexY, 0, occlusalY - 0.05);
  const lowerApexY = clamp(c.lowerApexY, occlusalY + 0.05, 1);
  return { left, right, occlusalY, upperApexY, lowerApexY };
}

export function statusCounts(p: JawEstimateParams): Record<ToothStatus, number> {
  const out: Record<ToothStatus, number> = { present: 0, missing: 0, implant: 0, crown: 0 };
  for (const t of Object.values(p.teeth)) out[t.status]++;
  return out;
}
