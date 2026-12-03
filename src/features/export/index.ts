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
  // the WebGL canvas is transparent (the stage light is CSS): put the stage behind it
  const src = gl.domElement;
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, out.height);
    bg.addColorStop(0, '#10131a');
    bg.addColorStop(1, '#0a0c10');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, out.width, out.height);
    const light = ctx.createRadialGradient(out.width / 2, out.height * 0.42, 0, out.width / 2, out.height * 0.42, Math.max(out.width, out.height) * 0.55);
    light.addColorStop(0, 'rgba(70,110,180,0.22)');
    light.addColorStop(1, 'rgba(70,110,180,0)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, 0, 0);
  }
  const canvas = ctx ? out : src;
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (blob) {
    download(blob, `${caseIdForFile()}-screenshot.png`);
    return;
  }
  const dataUrl = canvas.toDataURL('image/png');
  const res = await fetch(dataUrl);
  download(await res.blob(), `${caseIdForFile()}-screenshot.png`);
}

export const ESTIMATE_NOTE = 'Estimated from a 2D X-ray - personalised parametric model, not a measured reconstruction.';

/**
 * GLB of the visible generated model: the synthetic demo or an X-ray estimate.
 * Returns false if not possible (e.g. imported case - the original file is never re-exported).
 */
export async function exportDemoGlb(): Promise<boolean> {
  const c = useCaseStore.getState().currentCase;
  if (!c) return false;
  const estimated = c.sourceType === 'xray-estimate';
  if (!estimated && (c.sourceType !== 'synthetic-demo' || !c.isDemo)) return false;
  const objs = c.anatomyObjects;
  const scene = new Scene();
  scene.name = estimated ? `${c.id} estimated from a 2D X-ray` : `${c.id} synthetic demonstration anatomy`;
  const tmpMaterials: Material[] = [];
  const prep = (src: MeshStandardMaterial, opacity: number): Material => {
    const mat = src.clone();
    if ('emissive' in mat) mat.emissive.setRGB(0, 0, 0);
    mat.transparent = opacity < 1;
    mat.opacity = opacity;
    mat.depthWrite = true;
    tmpMaterials.push(mat);
    return mat;
  };
  for (const o of objs) {
    if (!estimated && !o.isSynthetic) continue;
    if (!isEffectivelyVisible(objs, o.id)) continue;
    const src = sceneRegistry.meshes.get(o.meshReference) as Mesh | undefined;
    if (!src?.isMesh || !(estimated ? src.userData.estimated : src.userData.synthetic)) continue;
    src.updateWorldMatrix(true, false);
    const mat = Array.isArray(src.material)
      ? src.material.map((m) => prep(m as MeshStandardMaterial, o.opacity))
      : prep(src.material as MeshStandardMaterial, o.opacity);
    const m = new Mesh(src.geometry, mat);
    m.name = o.fdiNumber ? `${o.id} (FDI ${o.fdiNumber})` : o.id;
    m.applyMatrix4(src.matrixWorld);
    m.userData = estimated
      ? { id: o.id, estimated: true, status: o.fdiNumber ? c.estimate?.teeth[o.fdiNumber]?.status : undefined }
      : { id: o.id, synthetic: true };
    scene.add(m);
  }
  if (scene.children.length === 0) return false;
  scene.userData = estimated
    ? { caseId: c.id, estimated: true, estimate: c.estimate, note: ESTIMATE_NOTE + ' ' + DISCLAIMER }
    : { caseId: c.id, synthetic: true, note: 'Synthetic demonstration anatomy - not patient data. ' + DISCLAIMER };
  try {
    const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
    const result = await new GLTFExporter().parseAsync(scene, { binary: true });
    const blob = new Blob([result as ArrayBuffer], { type: 'model/gltf-binary' });
    download(blob, `${caseIdForFile()}-${estimated ? 'estimated' : 'synthetic'}.glb`);
    return true;
  } finally {
    tmpMaterials.forEach((m) => m.dispose());
    scene.clear();
  }
}

function caseTitle(c: JawCase): string {
  return c.titleIsKey ? i18n.t(c.title, c.titleParams ?? {}) : c.title;
}

function estimateLines(c: JawCase): string[] {
  const e = c.estimate;
  if (c.sourceType !== 'xray-estimate' || !e) return [];
  const teeth = Object.values(e.teeth)
    .sort((a, b) => a.fdi - b.fdi)
    .filter((t) => t.status !== 'present' || t.rootScale !== 1 || t.tiltDeg !== 0)
    .map((t) => `  FDI ${t.fdi}: ${t.status}, root x${t.rootScale.toFixed(2)}, tilt ${t.tiltDeg.toFixed(1)} deg (${t.origin})`);
  return [
    '',
    'Estimate parameters (no image pixels):',
    `  X-ray file: ${c.xray?.fileName ?? '-'}${c.xray?.isSynthetic ? ' (synthetic sample)' : ''}`,
    `  Arch width x${e.archWidth.toFixed(2)}, arch depth x${e.archDepth.toFixed(2)}, bone height x${e.boneHeight.toFixed(2)}`,
    ...(teeth.length ? teeth : ['  All teeth: present, template proportions']),
  ];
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
      ...(c.sourceType === 'xray-estimate'
        ? {
            estimateNote: ESTIMATE_NOTE,
            // parameters only - X-ray pixels are never exported
            xray: c.xray ? { fileName: c.xray.fileName, width: c.xray.width, height: c.xray.height, isSynthetic: c.xray.isSynthetic } : undefined,
            estimate: c.estimate,
          }
        : {}),
      disclaimer: DISCLAIMER,
      notes: c.notes.map((n) => ({ id: n.id, text: n.text, createdAt: n.createdAt, object: objName(n.objectId) })),
    };
    download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${safeId}-notes.json`);
    return;
  }
  const lines = [
    `JawView case notes`,
    `Case: ${c.id} - ${caseTitle(c)}`,
    `Source: ${synthetic ? 'synthetic demonstration anatomy (not patient data)' : c.sourceType === 'xray-estimate' ? ESTIMATE_NOTE : 'local imported 3D model'}`,
    `Source type: ${c.sourceType}`,
    `Exported: ${exportedAt}`,
    DISCLAIMER,
    ...estimateLines(c),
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
