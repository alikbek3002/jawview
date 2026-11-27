import { describe, expect, it } from 'vitest';
import { Box3, Vector3, type Mesh } from 'three';
import { MAX_MODEL_BYTES, ModelLoadError, loadModelFiles, validateModelFiles } from '@/engines/geometry/modelLoader';
import { buildSyntheticJaw } from '@/engines/geometry/syntheticJaw';
import { buildDemoAnatomy, FDI_LOWER, FDI_UPPER, toothId } from '@/data/demoAnatomy';

const file = (name: string, size?: number) => {
  const f = new File(['x'], name);
  if (size !== undefined) Object.defineProperty(f, 'size', { value: size });
  return f;
};

describe('validateModelFiles', () => {
  it('accepts glb / stl as the main file', () => {
    const r = validateModelFiles([file('jaw.glb')]);
    expect(r.ok && r.main.name).toBe('jaw.glb');
    const s = validateModelFiles([file('scan.STL')]);
    expect(s.ok && s.main.name).toBe('scan.STL');
  });

  it('keeps extra resources for gltf', () => {
    const r = validateModelFiles([file('a.bin'), file('model.gltf'), file('tex.png')]);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.main.name).toBe('model.gltf');
      expect(r.extra.map((f) => f.name).sort()).toEqual(['a.bin', 'tex.png']);
    }
  });

  it('rejects empty input and unknown formats', () => {
    expect(validateModelFiles([])).toMatchObject({ ok: false, code: 'unsupported-format' });
    expect(validateModelFiles([file('model.obj')])).toMatchObject({ ok: false, code: 'unsupported-format' });
    expect(validateModelFiles([file('notes.pdf')])).toMatchObject({ ok: false, code: 'unsupported-format' });
  });

  it('marks DICOM / zip as a future module', () => {
    expect(validateModelFiles([file('IM0001.dcm')])).toMatchObject({ ok: false, code: 'dicom-not-yet' });
    expect(validateModelFiles([file('study.zip')])).toMatchObject({ ok: false, code: 'dicom-not-yet' });
  });

  it('never treats images as 3D anatomy', () => {
    expect(validateModelFiles([file('xray.jpg')])).toMatchObject({ ok: false, code: 'image-not-3d' });
    expect(validateModelFiles([file('a.png'), file('b.webp')])).toMatchObject({ ok: false, code: 'image-not-3d' });
  });

  it('enforces the size limit', () => {
    expect(validateModelFiles([file('big.stl', MAX_MODEL_BYTES + 1)])).toMatchObject({ ok: false, code: 'too-large' });
    expect(validateModelFiles([file('m.gltf', 10), file('b.bin', MAX_MODEL_BYTES)])).toMatchObject({
      ok: false,
      code: 'too-large',
    });
  });
});

describe('loadModelFiles', () => {
  it('reports missing gltf resources', async () => {
    const gltf = JSON.stringify({ asset: { version: '2.0' }, buffers: [{ uri: 'geo.bin', byteLength: 12 }] });
    const f = new File([gltf], 'm.gltf');
    await expect(loadModelFiles([f])).rejects.toMatchObject({ code: 'missing-resources' });
  });

  it('honours an aborted signal', async () => {
    const ac = new AbortController();
    ac.abort();
    const err = await loadModelFiles([file('x.stl')], ac.signal).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ModelLoadError);
    expect((err as ModelLoadError).code).toBe('cancelled');
  });

  it('parses an ASCII STL into one neutral imported mesh', async () => {
    const stl = `solid t
facet normal 0 0 1
 outer loop
  vertex 0 0 0
  vertex 10 0 0
  vertex 0 10 0
 endloop
endfacet
endsolid t`;
    // jsdom's File lacks arrayBuffer() in some versions; provide it
    const f = new File([stl], 'tri.stl');
    if (!f.arrayBuffer) Object.defineProperty(f, 'arrayBuffer', { value: async () => new TextEncoder().encode(stl).buffer });
    const m = await loadModelFiles([f]);
    expect(m.objects).toHaveLength(1);
    expect(m.objects[0]).toMatchObject({ type: 'mesh', source: 'imported-file', isSynthetic: false, parentId: null });
    expect(m.objects[0].fdiNumber).toBeUndefined();
    expect(m.triangleCount).toBe(1);
    m.dispose();
  });
});

describe('buildSyntheticJaw', () => {
  const jaw = buildSyntheticJaw();

  it('generates 2 jaws and 32 teeth', () => {
    expect(jaw.meshes.has('upper-jaw')).toBe(true);
    expect(jaw.meshes.has('lower-jaw')).toBe(true);
    const teeth = [...jaw.meshes.keys()].filter((k) => k.startsWith('tooth-'));
    expect(teeth).toHaveLength(32);
  });

  it('has a mesh for every demo object that references one', () => {
    const groups = new Set(['upper-teeth', 'lower-teeth']);
    for (const o of buildDemoAnatomy()) {
      if (groups.has(o.id)) continue;
      expect(jaw.meshes.get(o.meshReference), o.id).toBeDefined();
    }
  });

  it('places quadrants anatomically (patient right at -X, upper above lower)', () => {
    jaw.group.updateMatrixWorld(true);
    const center = (id: string) => {
      const m = jaw.meshes.get(id) as Mesh;
      return new Box3().setFromObject(m).getCenter(new Vector3());
    };
    expect(center(toothId(16)).x).toBeLessThan(0);
    expect(center(toothId(46)).x).toBeLessThan(0);
    expect(center(toothId(26)).x).toBeGreaterThan(0);
    expect(center(toothId(36)).x).toBeGreaterThan(0);
    expect(center(toothId(11)).y).toBeGreaterThan(center(toothId(41)).y);
    // incisors in front of molars
    expect(center(toothId(11)).z).toBeGreaterThan(center(toothId(16)).z);
    for (const fdi of [...FDI_UPPER, ...FDI_LOWER]) {
      const g = (jaw.meshes.get(toothId(fdi)) as Mesh).geometry;
      expect(g.getAttribute('position').count).toBeGreaterThan(100);
      expect(g.getAttribute('normal')).toBeDefined();
    }
  });

  it('is centred near the origin', () => {
    const box = new Box3().setFromObject(jaw.group);
    const c = box.getCenter(new Vector3());
    expect(c.length()).toBeLessThan(1);
  });
});
