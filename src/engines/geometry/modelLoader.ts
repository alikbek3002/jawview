import type { Object3D } from 'three';
import type { AnatomyObject } from '@/types/anatomy';

/**
 * CONTRACT (implemented by the viewer3d agent).
 *
 * Parses user-selected local files (GLB, GLTF + linked resources, STL) entirely
 * in the browser. Nothing is uploaded. Object URLs created for GLTF resources
 * must be revoked in dispose().
 *
 * Throws ModelLoadError with a stable `code` the UI maps to i18n `import.errors.<code>`.
 */

export const SUPPORTED_MODEL_EXTENSIONS = ['glb', 'gltf', 'stl'] as const;
export const FUTURE_EXTENSIONS = ['dcm', 'zip'] as const; // DICOM — next research build
export const MAX_MODEL_BYTES = 200 * 1024 * 1024; // 200 MB soft limit

export type ModelLoadErrorCode =
  | 'unsupported-format'
  | 'dicom-not-yet'
  | 'image-not-3d'
  | 'too-large'
  | 'missing-resources'
  | 'parse-failed'
  | 'empty-model'
  | 'cancelled';

export class ModelLoadError extends Error {
  code: ModelLoadErrorCode;
  detail?: string;
  constructor(code: ModelLoadErrorCode, detail?: string) {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

export interface LoadedModel {
  /** Centered, normalized root ready to be added to the scene */
  root: Object3D;
  /** One AnatomyObject per mesh: type 'mesh', source 'imported-file', no FDI */
  objects: AnatomyObject[];
  /** meshReference -> Object3D for sceneRegistry */
  meshes: Map<string, Object3D>;
  triangleCount: number;
  dispose: () => void;
}

export type ValidationResult =
  | { ok: true; main: File; extra: File[] }
  | { ok: false; code: ModelLoadErrorCode; detail?: string };

export { validateModelFiles, loadModelFiles } from './modelLoaderImpl';
