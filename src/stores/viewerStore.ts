import { create } from 'zustand';
import type { CameraPreset, ViewerTool, WorkspaceLayout } from '@/types/anatomy';

/**
 * Viewer UI state (tools, camera requests, layout).
 * Camera moves are *requests* with a nonce: the 3D scene watches `cameraRequest`
 * and animates; clicking the same preset twice still triggers a move.
 * FPS is written by the scene's real frame counter (null until measured).
 */
interface ViewerStoreState {
  activeTool: ViewerTool;
  cameraPreset: CameraPreset;
  /** `focusId`: turn the camera towards this anatomy object (keeps the whole model in view). */
  cameraRequest: { preset: CameraPreset | 'reset'; nonce: number; focusId?: string };
  layout: WorkspaceLayout;
  showGrid: boolean;
  showAxes: boolean;
  fullscreen: boolean;
  fps: number | null;
  modelLoaded: boolean;
  webglAvailable: boolean | null;
  screenshotRequest: number;

  setTool: (t: ViewerTool) => void;
  requestCameraPreset: (p: CameraPreset | 'reset') => void;
  /** Turn the camera to look at one object (a tooth) from outside the arch. */
  requestFocus: (objectId: string) => void;
  setLayout: (l: WorkspaceLayout) => void;
  toggleGrid: () => void;
  toggleAxes: () => void;
  setFullscreen: (v: boolean) => void;
  setFps: (fps: number | null) => void;
  setModelLoaded: (v: boolean) => void;
  setWebglAvailable: (v: boolean) => void;
}

export const useViewerStore = create<ViewerStoreState>((set) => ({
  activeTool: 'rotate',
  cameraPreset: 'iso',
  cameraRequest: { preset: 'iso', nonce: 0 },
  layout: '3d-focus',
  showGrid: true,
  showAxes: true,
  fullscreen: false,
  fps: null,
  modelLoaded: false,
  webglAvailable: null,
  screenshotRequest: 0,

  setTool: (activeTool) => set({ activeTool }),
  requestCameraPreset: (preset) =>
    set((s) => ({
      cameraPreset: preset === 'reset' ? 'iso' : preset,
      cameraRequest: { preset, nonce: s.cameraRequest.nonce + 1 },
    })),
  requestFocus: (focusId) =>
    set((s) => ({ cameraRequest: { preset: s.cameraPreset, nonce: s.cameraRequest.nonce + 1, focusId } })),
  setLayout: (layout) => set({ layout }),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  toggleAxes: () => set((s) => ({ showAxes: !s.showAxes })),
  setFullscreen: (fullscreen) => set({ fullscreen }),
  setFps: (fps) => set({ fps }),
  setModelLoaded: (modelLoaded) => set({ modelLoaded }),
  setWebglAvailable: (webglAvailable) => set({ webglAvailable }),
}));
