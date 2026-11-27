import { Mesh, Scene, type Material, type MeshStandardMaterial } from 'three';
import i18n from '@/i18n';
import type { JawCase } from '@/types/anatomy';
import { sceneRegistry } from '@/services/sceneRegistry';
import { isEffectivelyVisible, useCaseStore } from '@/stores/caseStore';

/**
 * Local exports. Everything is generated in the browser and downloaded via an
 * Object URL that is revoked right after the click. Original user files are
 * never modified or re-exported.
 */

export const DISCLAIMER = 'Research prototype. Not intended for diagnosis or clinical decision-making.';

function caseIdForFile(): string {
  const id = useCaseStore.getState().currentCase?.id ?? 'JV-SESSION';
  return id.replace(/[^\w.-]+/g, '_');
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** PNG of the current 3D view (uses sceneRegistry.gl). */
export async function exportScreenshot(): Promise<void> {
  const { gl, scene, camera } = sceneRegistry;
  if (!gl || !scene || !camera) throw new Error('3D view is not ready');
  // render synchronously right before reading, so no preserveDrawingBuffer is needed
  gl.render(scene, camera);
  const blob = await new Promise<Blob | null>((resolve) => gl.domElement.toBlob(resolve, 'image/png'));
  if (blob) {
    download(blob, `${caseIdForFile()}-screenshot.png`);
    return;
  }
  const dataUrl = gl.domElement.toDataURL('image/png');
  const res = await fetch(dataUrl);
  download(await res.blob(), `${caseIdForFile()}-screenshot.png`);
}

/** GLB of the visible synthetic demo model only. Returns false if not possible (e.g. imported case). */
export async function exportDemoGlb(): Promise<boolean> {
  const c = useCaseStore.getState().currentCase;
  if (!c || c.sourceType !== 'synthetic-demo' || !c.isDemo) return false;
  const objs = c.anatomyObjects;
  const scene = new Scene();
  scene.name = `${c.id} synthetic demonstration anatomy`;
  const tmpMaterials: Material[] = [];
  for (const o of objs) {
    if (!o.isSynthetic || !isEffectivelyVisible(objs, o.id)) continue;
    const src = sceneRegistry.meshes.get(o.meshReference) as Mesh | undefined;
    if (!src?.isMesh || !src.userData.synthetic) continue;
    src.updateWorldMatrix(true, false);
    const mat = (src.material as MeshStandardMaterial).clone();
    if ('emissive' in mat) mat.emissive.setRGB(0, 0, 0);
    mat.transparent = o.opacity < 1;
    mat.opacity = o.opacity;
    mat.depthWrite = true;
    tmpMaterials.push(mat);
    const m = new Mesh(src.geometry, mat);
    m.name = o.fdiNumber ? `${o.id} (FDI ${o.fdiNumber})` : o.id;
    m.applyMatrix4(src.matrixWorld);
    m.userData = { id: o.id, synthetic: true };
    scene.add(m);
  }
  if (scene.children.length === 0) return false;
  scene.userData = { caseId: c.id, synthetic: true, note: 'Synthetic demonstration anatomy - not patient data. ' + DISCLAIMER };
  try {
    const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
    const result = await new GLTFExporter().parseAsync(scene, { binary: true });
    const blob = new Blob([result as ArrayBuffer], { type: 'model/gltf-binary' });
    download(blob, `${caseIdForFile()}-synthetic.glb`);
    return true;
  } finally {
    tmpMaterials.forEach((m) => m.dispose());
    scene.clear();
  }
}

function caseTitle(c: JawCase): string {
  return c.titleIsKey ? i18n.t(c.title) : c.title;
}

/** Download case notes; never includes file contents. */
export function exportNotes(c: JawCase, format: 'json' | 'txt'): void {
  const objName = (id?: string | null) => {
    if (!id) return null;
    const o = c.anatomyObjects.find((x) => x.id === id);
    if (!o) return id;
    return o.fdiNumber ? `${o.id} (FDI ${o.fdiNumber})` : o.nameIsKey ? i18n.t(o.name) : o.name;
  };
  const synthetic = c.sourceType === 'synthetic-demo';
  const exportedAt = new Date().toISOString();
  const safeId = c.id.replace(/[^\w.-]+/g, '_');
  if (format === 'json') {
    const data = {
      caseId: c.id,
      title: caseTitle(c),
      sourceType: c.sourceType,
      synthetic,
      exportedAt,
      disclaimer: DISCLAIMER,
      notes: c.notes.map((n) => ({ id: n.id, text: n.text, createdAt: n.createdAt, object: objName(n.objectId) })),
    };
    download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${safeId}-notes.json`);
    return;
  }
  const lines = [
    `JawView case notes`,
    `Case: ${c.id} - ${caseTitle(c)}`,
    `Source: ${synthetic ? 'synthetic demonstration anatomy (not patient data)' : 'local imported 3D model'}`,
    `Exported: ${exportedAt}`,
    DISCLAIMER,
    '',
    ...(c.notes.length
      ? c.notes.map((n) => {
          const on = objName(n.objectId);
          return `- [${n.createdAt}]${on ? ` (${on})` : ''} ${n.text}`;
        })
      : ['(no notes)']),
    '',
  ];
  download(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }), `${safeId}-notes.txt`);
}
