import type { JawEstimateParams, ToothStatus, XrayImageMeta } from './xray';

/**
 * Core domain types for JawView v0.1.
 * Shared contract between stores, 3D engine, UI and future engines.
 */

export type AnatomyObjectType =
  | 'jaw' // upper / lower jaw bone
  | 'tooth-group' // upper teeth / lower teeth container
  | 'tooth' // individual tooth
  | 'structure' // additional structure, only if present in the model
  | 'mesh'; // generic mesh from an imported file (no clinical meaning)

/** Where the object came from. Never claim 'ai-segmentation' until a real model ran. */
export type AnatomySource = 'synthetic-demo' | 'imported-file' | 'xray-estimate';

export type Arch = 'upper' | 'lower';

export interface AnatomyObject {
  id: string;
  /** i18n key for demo objects, or raw name for imported meshes */
  name: string;
  /** true when `name` is an i18n key */
  nameIsKey: boolean;
  type: AnatomyObjectType;
  /** Key into the scene registry (services/sceneRegistry) */
  meshReference: string;
  parentId: string | null;
  visibility: boolean;
  opacity: number; // 0..1
  color: string; // hex
  /** FDI two-digit number. Only set for reliably mapped teeth (synthetic demo). */
  fdiNumber?: number;
  arch?: Arch;
  /** Only for teeth of an 'xray-estimate' case: status from the doctor's annotation. */
  toothStatus?: ToothStatus;
  source: AnatomySource;
  isSynthetic: boolean;
}

export type CaseSourceType = 'synthetic-demo' | 'imported-3d-model' | 'xray-estimate';
export type ProcessingStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface CaseNote {
  id: string;
  text: string;
  createdAt: string; // ISO
  objectId?: string | null;
}

export interface JawCase {
  id: string;
  /** i18n key for demo cases, raw file name for imported ones */
  title: string;
  titleIsKey: boolean;
  /** interpolation values when `title` is an i18n key (e.g. the time an X-ray was opened) */
  titleParams?: Record<string, string>;
  sourceType: CaseSourceType;
  createdAt: string;
  anatomyObjects: AnatomyObject[];
  notes: CaseNote[];
  processingStatus: ProcessingStatus;
  isDemo: boolean;
  /** Only for sourceType 'xray-estimate': parameters the 3D jaw is generated from */
  estimate?: JawEstimateParams;
  /** Only for 'xray-estimate': metadata of the local X-ray (pixels are never stored here) */
  xray?: XrayImageMeta;
}

export type ViewerTool = 'select' | 'rotate' | 'pan' | 'zoom';
export type CameraPreset = 'iso' | 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom';
/** split: 3D + case info (demo) or X-ray side by side (estimate); blend: X-ray ↔ 3D slider (estimate only). */
export type WorkspaceLayout = '3d-focus' | 'split' | 'blend';

export interface ViewerState {
  activeTool: ViewerTool;
  cameraPreset: CameraPreset;
  selectedObjectId: string | null;
  hoveredObjectId: string | null;
  layout: WorkspaceLayout;
  objectsVisibility: Record<string, boolean>;
  objectsOpacity: Record<string, number>;
  fullscreen: boolean;
}

export type SegmentationStatus = 'idle' | 'preparing' | 'running' | 'completed' | 'cancelled' | 'error';

export interface SegmentationJob {
  id: string;
  provider: string;
  status: SegmentationStatus;
  progress: number; // 0..1
  /** Current step i18n key */
  stepKey: string | null;
  /** Always true for DemoSegmentationProvider */
  isSimulation: boolean;
  result: { revealedObjectIds: string[] } | null;
  error: string | null;
}
