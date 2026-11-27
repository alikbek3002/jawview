// STUB — replaced by the viewer3d agent. Signatures are the contract.
import type { JawCase } from '@/types/anatomy';

/** PNG of the current 3D view (uses sceneRegistry.gl). */
export async function exportScreenshot(): Promise<void> {}
/** GLB of the visible synthetic demo model only. Returns false if not possible (e.g. imported case). */
export async function exportDemoGlb(): Promise<boolean> {
  return false;
}
/** Download case notes; never includes file contents. */
export function exportNotes(_c: JawCase, _format: 'json' | 'txt'): void {}
