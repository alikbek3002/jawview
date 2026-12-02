import { describe, expect, it } from 'vitest';
import { Box3, Vector3, type Material, type Mesh, type MeshStandardMaterial } from 'three';
import { buildSyntheticJaw } from '@/engines/geometry/syntheticJaw';
import { defaultEstimate } from '@/data/defaultEstimate';
import { buildEstimatedAnatomy } from '@/stores/caseStore';
import { toothId } from '@/data/demoAnatomy';
import type { JawEstimateParams } from '@/types/xray';

const mats = (m: Mesh): Material[] => (Array.isArray(m.material) ? m.material : [m.material]);

function params(patch: (p: JawEstimateParams) => void = () => {}): JawEstimateParams {
  const p = defaultEstimate();
  patch(p);
  return p;
}

describe('buildSyntheticJaw(params) — X-ray estimate', () => {
  it('no params keeps the demo: 2 jaws + 32 teeth = 34 meshes', () => {
    const j = buildSyntheticJaw();
    expect(j.meshes.size).toBe(34);
    j.dispose();
  });

  it('template params give the same 34 meshes', () => {
    const j = buildSyntheticJaw(params());
    expect(j.meshes.size).toBe(34);
    expect(j.meshes.get('upper-jaw')?.userData.estimated).toBe(true);
    j.dispose();
  });

  it('a missing tooth yields no mesh, neighbours stay', () => {
    const j = buildSyntheticJaw(
      params((p) => {
        p.teeth[36].status = 'missing';
        p.teeth[11].status = 'missing';
      }),
    );
    expect(j.meshes.has(toothId(36))).toBe(false);
    expect(j.meshes.has(toothId(11))).toBe(false);
    expect(j.meshes.has(toothId(35))).toBe(true);
    expect(j.meshes.size).toBe(32);
    j.dispose();
  });

  it('every estimated anatomy object has a mesh and vice versa', () => {
    const p = params((q) => {
      q.teeth[46].status = 'missing';
      q.teeth[26].status = 'implant';
      q.teeth[14].status = 'crown';
    });
    const j = buildSyntheticJaw(p);
    const refs = buildEstimatedAnatomy(p)
      .filter((o) => o.type !== 'tooth-group')
      .map((o) => o.meshReference);
    expect(new Set(refs)).toEqual(new Set(j.meshes.keys()));
    j.dispose();
  });

  it('an implant tooth is one mesh with a metallic fixture and a ceramic crown', () => {
    const j = buildSyntheticJaw(params((p) => (p.teeth[36].status = 'implant')));
    const m = j.meshes.get(toothId(36))!;
    expect(m.isMesh).toBe(true);
    const ms = mats(m) as MeshStandardMaterial[];
    expect(ms.some((x) => x.metalness > 0.9)).toBe(true);
    expect(ms.some((x) => x.metalness < 0.2)).toBe(true);
    expect(m.geometry.groups.length).toBe(2);
    expect(m.userData.anatomyId).toBe(toothId(36));
    // a natural tooth stays a single non-metallic material
    const n = mats(j.meshes.get(toothId(37))!) as MeshStandardMaterial[];
    expect(n).toHaveLength(1);
    expect(n[0].metalness).toBe(0);
    j.dispose();
  });

  it('a crowned tooth keeps its root and gets a prosthetic crown material', () => {
    const j = buildSyntheticJaw(params((p) => (p.teeth[16].status = 'crown')));
    const ms = mats(j.meshes.get(toothId(16))!);
    expect(ms).toHaveLength(2);
    expect(ms[1].userData.prosthetic).toBe('crown');
    j.dispose();
  });

  it('archWidth 1.1 widens the model in X', () => {
    const width = (k: number) => {
      const j = buildSyntheticJaw(params((p) => (p.archWidth = k)));
      j.group.updateMatrixWorld(true);
      const w = new Box3().setFromObject(j.group).getSize(new Vector3()).x;
      j.dispose();
      return w;
    };
    expect(width(1.1)).toBeGreaterThan(width(1.0) * 1.05);
  });

  it('archDepth and boneHeight change Z and Y extents', () => {
    const size = (patch: (p: JawEstimateParams) => void) => {
      const j = buildSyntheticJaw(params(patch));
      j.group.updateMatrixWorld(true);
      const s = new Box3().setFromObject(j.group).getSize(new Vector3());
      j.dispose();
      return s;
    };
    const base = size(() => {});
    expect(size((p) => (p.archDepth = 1.15)).z).toBeGreaterThan(base.z);
    expect(size((p) => (p.boneHeight = 0.7)).y).toBeLessThan(base.y);
  });

  it('rootScale lengthens the root and tilt moves the crown', () => {
    const box = (patch: (p: JawEstimateParams) => void) => {
      const j = buildSyntheticJaw(params(patch));
      j.group.updateMatrixWorld(true);
      const b = new Box3().setFromObject(j.meshes.get(toothId(43))!);
      j.dispose();
      return b;
    };
    const base = box(() => {});
    const longer = box((p) => (p.teeth[43].rootScale = 1.4));
    expect(longer.getSize(new Vector3()).y).toBeGreaterThan(base.getSize(new Vector3()).y + 3);
    const tilted = box((p) => (p.teeth[43].tiltDeg = 20));
    expect(tilted.getCenter(new Vector3()).distanceTo(base.getCenter(new Vector3()))).toBeGreaterThan(0.5);
  });

  it('builds fast enough for live sliders', () => {
    buildSyntheticJaw(params()).dispose(); // warm up
    // Best of several builds: a single wall-clock sample fails whenever the machine is busy
    // (other test files run in parallel), while a real slowdown makes every build slow.
    let best = Infinity;
    for (let i = 0; i < 5 && best >= 600; i++) {
      const t0 = performance.now();
      const j = buildSyntheticJaw(params((p) => (p.teeth[26].status = 'implant')));
      best = Math.min(best, performance.now() - t0);
      j.dispose();
    }
    expect(best).toBeLessThan(600); // ~50-150 ms in a browser; jsdom + CI is slower
  });
});
