import { Color, type Material, type Mesh, type Object3D } from 'three';
import type { AnatomyObject } from '@/types/anatomy';
import { sceneRegistry } from '@/services/sceneRegistry';

export const ACCENT = new Color('#43D9BA');
export const HOVER = new Color('#38A9C4');
const BLACK = new Color(0, 0, 0);

type EmissiveMat = Material & { color?: Color; emissive?: Color; emissiveIntensity?: number };

/** Effective visibility for all objects (object and all ancestors visible), O(n·depth). */
export function effectiveVisibility(objs: AnatomyObject[]): Map<string, boolean> {
  const byId = new Map(objs.map((o) => [o.id, o]));
  const out = new Map<string, boolean>();
  const resolve = (o: AnatomyObject): boolean => {
    const cached = out.get(o.id);
    if (cached !== undefined) return cached;
    let v = o.visibility;
    if (v && o.parentId) {
      const p = byId.get(o.parentId);
      if (p) v = resolve(p);
    }
    out.set(o.id, v);
    return v;
  };
  objs.forEach(resolve);
  return out;
}

function materialsOf(o: Object3D): EmissiveMat[] {
  const m = o as Mesh;
  if (!m.isMesh) return [];
  return (Array.isArray(m.material) ? m.material : [m.material]) as EmissiveMat[];
}

/** Every mesh (incl. children of a registered object) for a mesh reference. */
function meshesFor(ref: string): Mesh[] {
  const root = sceneRegistry.meshes.get(ref);
  if (!root) return [];
  const out: Mesh[] = [];
  root.traverse((o) => {
    if ((o as Mesh).isMesh) out.push(o as Mesh);
  });
  return out;
}

/**
 * Pushes store state (visibility, opacity, color, hover/selection highlight)
 * onto the live Three.js materials. Called from a zustand subscription, not
 * from React render.
 */
export function applyAnatomyState(objs: AnatomyObject[], selectedId: string | null, hoveredId: string | null) {
  const vis = effectiveVisibility(objs);
  for (const o of objs) {
    for (const mesh of meshesFor(o.meshReference)) {
      mesh.visible = vis.get(o.id) ?? true;
      for (const mat of materialsOf(mesh)) {
        const transparent = o.opacity < 0.999;
        if (mat.transparent !== transparent) {
          mat.transparent = transparent;
          mat.needsUpdate = true;
        }
        mat.opacity = o.opacity;
        mat.depthWrite = !transparent;
        if (mat.color && !mat.userData.keepColor) {
          mat.color.set(o.color);
          // bright enamel saturates emissive under tone mapping: tint the base colour too
          if (o.id === selectedId) mat.color.lerp(ACCENT, 0.5);
          else if (o.id === hoveredId) mat.color.lerp(HOVER, 0.2);
        }
        if (mat.emissive) {
          if (o.id === selectedId) {
            mat.emissive.copy(ACCENT);
            mat.emissiveIntensity = 0.6;
          } else if (o.id === hoveredId) {
            mat.emissive.copy(HOVER);
            mat.emissiveIntensity = 0.3;
          } else {
            mat.emissive.copy(BLACK);
            mat.emissiveIntensity = 1;
          }
        }
      }
      // transparent objects render after opaque ones; selected on top of siblings
      mesh.renderOrder = o.opacity < 0.999 ? 1 : 0;
    }
  }
}
