import { Color, type Material, type Mesh, type Object3D } from 'three';
import type { AnatomyObject } from '@/types/anatomy';
import type { ToothStatus } from '@/types/xray';
import { sceneRegistry } from '@/services/sceneRegistry';

/** Selection = the UI accent (calm blue), hover = a lighter neutral. No glow. */
export const ACCENT = new Color('#7aa7f5');
export const HOVER = new Color('#c9d3e3');
const BLACK = new Color(0, 0, 0);
/** Tooth-status colours, the same as on the X-ray and the chart (--jv-implant / --jv-crown). */
const STATUS_TINT: Partial<Record<ToothStatus, Color>> = {
  implant: new Color('#a593f2'),
  crown: new Color('#d9a94f'),
};
/** Bone opacity while "Roots" is on. */
export const ROOTS_BONE_OPACITY = 0.2;

type EmissiveMat = Material & { color?: Color; emissive?: Color; emissiveIntensity?: number };

export interface ViewFlags {
  /** see-through bone so roots are visible */
  showRoots?: boolean;
  /** tint implant / crown teeth and show missing-tooth markers */
  highlightChanges?: boolean;
}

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

/** Opacity actually used for an object: the stored one, bone capped while "Roots" is on. */
export function effectiveOpacity(o: AnatomyObject, flags: ViewFlags): number {
  if (flags.showRoots && o.type === 'jaw') return Math.min(o.opacity, ROOTS_BONE_OPACITY);
  return o.opacity;
}

/**
 * Pushes store state (visibility, opacity, color, hover/selection highlight, view flags)
 * onto the live Three.js materials. Called from zustand subscriptions, not from React render.
 */
export function applyAnatomyState(objs: AnatomyObject[], selectedId: string | null, hoveredId: string | null, flags: ViewFlags = {}) {
  const vis = effectiveVisibility(objs);
  for (const o of objs) {
    const opacity = effectiveOpacity(o, flags);
    const tint = flags.highlightChanges && o.toothStatus ? STATUS_TINT[o.toothStatus] : undefined;
    for (const mesh of meshesFor(o.meshReference)) {
      mesh.visible = vis.get(o.id) ?? true;
      for (const mat of materialsOf(mesh)) {
        const transparent = opacity < 0.999;
        if (mat.transparent !== transparent) {
          mat.transparent = transparent;
          mat.needsUpdate = true;
        }
        mat.opacity = opacity;
        mat.depthWrite = !transparent;
        if (mat.color && !mat.userData.keepColor) {
          mat.color.set(o.color);
          // bright enamel saturates emissive under tone mapping: tint the base colour too
          if (o.id === selectedId) mat.color.lerp(ACCENT, 0.45);
          else if (o.id === hoveredId) mat.color.lerp(HOVER, 0.25);
        }
        if (mat.emissive) {
          if (o.id === selectedId) {
            mat.emissive.copy(ACCENT);
            mat.emissiveIntensity = 0.22;
          } else if (tint) {
            mat.emissive.copy(tint);
            mat.emissiveIntensity = 0.4;
          } else if (o.id === hoveredId) {
            mat.emissive.copy(HOVER);
            mat.emissiveIntensity = 0.12;
          } else {
            mat.emissive.copy(BLACK);
            mat.emissiveIntensity = 1;
          }
        }
      }
      // transparent objects render after opaque ones; selected on top of siblings
      mesh.renderOrder = opacity < 0.999 ? 1 : 0;
    }
  }
  // missing-tooth markers: visible with "changes", and only while their arch's jaw is shown
  for (const [ref, obj] of sceneRegistry.meshes) {
    if (!ref.startsWith('gap-')) continue;
    const fdi = Number(ref.slice(4));
    const jawId = fdi < 30 ? 'upper-jaw' : 'lower-jaw';
    obj.visible = !!flags.highlightChanges && (vis.get(jawId) ?? true);
  }
}
