import {
  Box3,
  BufferGeometry,
  Group,
  LoadingManager,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Texture,
  Vector3,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { AnatomyObject } from '@/types/anatomy';
import {
  FUTURE_EXTENSIONS,
  MAX_MODEL_BYTES,
  ModelLoadError,
  SUPPORTED_MODEL_EXTENSIONS,
  type LoadedModel,
  type ValidationResult,
} from './modelLoader';

/**
 * Local-only parsing of user 3D models. Files never leave the browser:
 * they are read with File.arrayBuffer()/text() and GLTF resources are served
 * from Object URLs created from the user's own files.
 */

const IMAGE_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'];
/** Target size of the largest dimension after normalization (matches the demo jaw scale). */
export const NORMALIZED_SIZE = 90;
const NEUTRAL_COLOR = '#d9d4cc';

export function extOf(name: string): string {
  const i = name.lastIndexOf('.');
  return i < 0 ? '' : name.slice(i + 1).toLowerCase();
}

function baseName(path: string): string {
  let p = path;
  try {
    p = decodeURIComponent(path);
  } catch {
    /* keep raw */
  }
  p = p.split(/[?#]/)[0];
  const parts = p.split(/[\\/]/);
  return parts[parts.length - 1].toLowerCase();
}

export function validateModelFiles(files: File[]): ValidationResult {
  if (!files || files.length === 0) return { ok: false, code: 'unsupported-format', detail: 'no files' };
  const exts = files.map((f) => extOf(f.name));

  const total = files.reduce((s, f) => s + f.size, 0);

  const main =
    files.find((f) => extOf(f.name) === 'glb') ??
    files.find((f) => extOf(f.name) === 'gltf') ??
    files.find((f) => extOf(f.name) === 'stl');

  if (!main) {
    if (exts.some((e) => (FUTURE_EXTENSIONS as readonly string[]).includes(e)))
      return { ok: false, code: 'dicom-not-yet' };
    if (exts.every((e) => IMAGE_EXT.includes(e))) return { ok: false, code: 'image-not-3d' };
    return { ok: false, code: 'unsupported-format', detail: exts.filter(Boolean).join(', ') || undefined };
  }
  if (!(SUPPORTED_MODEL_EXTENSIONS as readonly string[]).includes(extOf(main.name)))
    return { ok: false, code: 'unsupported-format' };

  const extra = extOf(main.name) === 'gltf' ? files.filter((f) => f !== main) : [];
  const used = extOf(main.name) === 'gltf' ? total : main.size;
  if (used > MAX_MODEL_BYTES) return { ok: false, code: 'too-large', detail: String(used) };
  return { ok: true, main, extra };
}

function abortable<T>(p: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return p;
  if (signal.aborted) return Promise.reject(new ModelLoadError('cancelled'));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new ModelLoadError('cancelled'));
    signal.addEventListener('abort', onAbort, { once: true });
    p.then(
      (v) => {
        signal.removeEventListener('abort', onAbort);
        resolve(v);
      },
      (e) => {
        signal.removeEventListener('abort', onAbort);
        reject(e);
      },
    );
  });
}

function collectDisposables(root: Object3D) {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  root.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    geometries.add(m.geometry);
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      if (!mat) continue;
      materials.add(mat);
      for (const v of Object.values(mat as unknown as Record<string, unknown>)) {
        if (v && (v as Texture).isTexture) textures.add(v as Texture);
      }
    }
  });
  return { geometries, materials, textures };
}

function disposeTree(root: Object3D) {
  const { geometries, materials, textures } = collectDisposables(root);
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => {
    (t.image as ImageBitmap | undefined)?.close?.();
    t.dispose();
  });
}

function neutralMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: NEUTRAL_COLOR, roughness: 0.7, metalness: 0 });
}

async function parseGltf(main: File, extra: File[], signal?: AbortSignal) {
  const urls = new Map<string, string>();
  for (const f of extra) urls.set(f.name.toLowerCase(), URL.createObjectURL(f));
  const missing = new Set<string>();
  const manager = new LoadingManager();
  manager.setURLModifier((url) => {
    if (/^(data|blob):/i.test(url)) return url;
    const hit = urls.get(baseName(url));
    if (hit) return hit;
    missing.add(baseName(url));
    // Never fetch from network/disk: point at an empty blob-less URL that fails locally.
    return 'data:application/octet-stream;base64,';
  });
  const loader = new GLTFLoader(manager);
  const revoke = () => urls.forEach((u) => URL.revokeObjectURL(u));
  try {
    const data = extOf(main.name) === 'glb' ? await abortable(main.arrayBuffer(), signal) : await abortable(main.text(), signal);
    if (typeof data === 'string') {
      // detect missing external resources before parsing
      try {
        const json = JSON.parse(data) as { buffers?: { uri?: string }[]; images?: { uri?: string }[] };
        for (const r of [...(json.buffers ?? []), ...(json.images ?? [])]) {
          if (r.uri && !/^data:/i.test(r.uri) && !urls.has(baseName(r.uri))) missing.add(baseName(r.uri));
        }
      } catch (e) {
        throw new ModelLoadError('parse-failed', e instanceof Error ? e.message : String(e));
      }
      if (missing.size) throw new ModelLoadError('missing-resources', [...missing].join(', '));
    }
    const gltf = await abortable(loader.parseAsync(data, ''), signal);
    if (missing.size) {
      disposeTree(gltf.scene);
      throw new ModelLoadError('missing-resources', [...missing].join(', '));
    }
    return { root: gltf.scene as Object3D, revoke };
  } catch (e) {
    revoke();
    if (e instanceof ModelLoadError) throw e;
    if (missing.size) throw new ModelLoadError('missing-resources', [...missing].join(', '));
    throw new ModelLoadError('parse-failed', e instanceof Error ? e.message : String(e));
  }
}

async function parseStl(main: File, signal?: AbortSignal) {
  const buf = await abortable(main.arrayBuffer(), signal);
  let geo: BufferGeometry;
  try {
    geo = new STLLoader().parse(buf);
  } catch (e) {
    throw new ModelLoadError('parse-failed', e instanceof Error ? e.message : String(e));
  }
  const count = geo.getAttribute('position')?.count ?? 0;
  if (count > 0 && count < 3_000_000) {
    // weld facets for smooth shading (scanner STLs are flat-faceted)
    geo.deleteAttribute('normal');
    const welded = mergeVertices(geo, 1e-4);
    geo.dispose();
    geo = welded;
  }
  geo.computeVertexNormals();
  const mesh = new Mesh(geo, neutralMaterial());
  mesh.name = main.name.replace(/\.stl$/i, '');
  const root = new Group();
  root.add(mesh);
  return { root: root as Object3D, revoke: () => {} };
}

export async function loadModelFiles(files: File[], signal?: AbortSignal): Promise<LoadedModel> {
  if (signal?.aborted) throw new ModelLoadError('cancelled');
  const v = validateModelFiles(files);
  if (!v.ok) throw new ModelLoadError(v.code, v.detail);
  const isStl = extOf(v.main.name) === 'stl';
  const { root: inner, revoke } = isStl ? await parseStl(v.main, signal) : await parseGltf(v.main, v.extra, signal);

  if (signal?.aborted) {
    disposeTree(inner);
    revoke();
    throw new ModelLoadError('cancelled');
  }

  // One material per mesh so visibility/opacity/color can be edited per object.
  const meshList: Mesh[] = [];
  inner.updateMatrixWorld(true);
  inner.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh && m.geometry?.getAttribute('position')?.count) meshList.push(m);
  });
  if (meshList.length === 0) {
    disposeTree(inner);
    revoke();
    throw new ModelLoadError('empty-model');
  }

  const objects: AnatomyObject[] = [];
  const meshes = new Map<string, Object3D>();
  let triangleCount = 0;
  meshList.forEach((m, i) => {
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const cloned = mats.map((mat) => (mat ? mat.clone() : neutralMaterial()));
    m.material = Array.isArray(m.material) ? cloned : cloned[0];
    const first = cloned[0] as MeshStandardMaterial;
    const color = first?.color ? `#${first.color.getHexString()}` : NEUTRAL_COLOR;
    const ref = `imported-${i}`;
    const id = `mesh-${i}`;
    m.userData.anatomyId = id;
    m.userData.meshReference = ref;
    m.userData.synthetic = false;
    const g = m.geometry;
    triangleCount += Math.floor((g.index ? g.index.count : g.getAttribute('position').count) / 3);
    meshes.set(ref, m);
    objects.push({
      id,
      name: m.name || `Mesh ${i + 1}`,
      nameIsKey: false,
      type: 'mesh',
      meshReference: ref,
      parentId: null,
      visibility: true,
      opacity: 1,
      color,
      source: 'imported-file',
      isSynthetic: false,
    });
  });

  // centre + normalise
  const box = new Box3().setFromObject(inner);
  const size = box.getSize(new Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);
  if (!isFinite(maxDim) || maxDim <= 0) {
    disposeTree(inner);
    revoke();
    throw new ModelLoadError('empty-model');
  }
  const scale = NORMALIZED_SIZE / maxDim;
  const center = box.getCenter(new Vector3());
  const root = new Group();
  root.name = 'imported-root';
  // world = scale * (p - center)
  const holder = new Group();
  holder.add(inner);
  holder.position.copy(center).multiplyScalar(-scale);
  holder.scale.setScalar(scale);
  root.add(holder);
  root.updateMatrixWorld(true);

  let disposed = false;
  return {
    root,
    objects,
    meshes,
    triangleCount,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      disposeTree(root);
      revoke();
    },
  };
}
