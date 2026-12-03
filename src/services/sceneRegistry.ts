import type { Object3D, WebGLRenderer, Scene, Camera } from 'three';

/**
 * Non-reactive registry of live Three.js objects.
 * Keeps heavy GPU objects OUT of React/Zustand state.
 *
 * - `meshes`: meshReference -> Object3D (demo tooth meshes, imported meshes)
 * - `importedRoot`: root of the currently imported user model (or null)
 * - `gl/scene/camera`: set by the active JawScene, used by export (screenshot, GLB)
 *
 * OWNER: features/viewer3d. Other features only read.
 */

type Disposable = { dispose: () => void };

class SceneRegistry {
  meshes = new Map<string, Object3D>();
  importedRoot: Object3D | null = null;
  private importedDispose: Disposable | null = null;
  gl: WebGLRenderer | null = null;
  scene: Scene | null = null;
  camera: Camera | null = null;

  register(ref: string, obj: Object3D) {
    this.meshes.set(ref, obj);
  }
  unregister(ref: string, obj?: Object3D) {
    if (!obj || this.meshes.get(ref) === obj) this.meshes.delete(ref);
  }

  /** Set the imported model root and its disposer (geometry, materials, textures, object URLs). */
  setImported(root: Object3D, disposer: Disposable) {
    this.disposeImported();
    this.importedRoot = root;
    this.importedDispose = disposer;
  }

  disposeImported() {
    this.importedDispose?.dispose();
    this.importedDispose = null;
    this.importedRoot = null;
  }

  /** Bumped whenever a model (group) is committed to the scene: re-bake shadows, play the intro. */
  modelVersion = 0;
  modelRoot: Object3D | null = null;
  private modelListeners = new Set<() => void>();
  modelCommitted(root: Object3D) {
    this.modelRoot = root;
    this.modelVersion++;
    this.modelListeners.forEach((l) => l());
  }
  onModelChange(cb: () => void): () => void {
    this.modelListeners.add(cb);
    return () => this.modelListeners.delete(cb);
  }

  setRenderContext(gl: WebGLRenderer | null, scene: Scene | null, camera: Camera | null) {
    this.gl = gl;
    this.scene = scene;
    this.camera = camera;
  }
}

export const sceneRegistry = new SceneRegistry();
