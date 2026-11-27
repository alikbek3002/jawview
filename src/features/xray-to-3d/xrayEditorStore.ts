import { create } from 'zustand';
import type { JawEstimateParams, PanoramicCalibration, ToothEstimate, ToothStatus } from '@/types/xray';
import { defaultEstimate, ESTIMATE_LIMITS } from '@/data/defaultEstimate';
import { DEFAULT_CALIBRATION, nextStatus, normalizeCalibration } from '@/engines/xray/calibration';

/**
 * Editor state of the X-ray → 3D flow. In memory only; survives navigation to
 * the workspace and back ("Edit estimate"), not a page reload.
 */

export type XrayStep = 'load' | 'calibrate' | 'annotate' | 'result';
export const XRAY_STEPS: XrayStep[] = ['load', 'calibrate', 'annotate', 'result'];
export type GlobalParam = 'archWidth' | 'archDepth' | 'boneHeight';

interface XrayEditorState {
  step: XrayStep;
  /** xraySession version the editor was started for */
  sessionVersion: number;
  calib: PanoramicCalibration;
  params: JawEstimateParams;
  selectedFdi: number | null;
  /** null = click cycles the status; otherwise click paints this status */
  brush: ToothStatus | null;

  /** `params` prefills the annotation (used for the synthetic sample, whose truth is known). */
  begin: (sessionVersion: number, calib?: PanoramicCalibration, params?: JawEstimateParams) => void;
  setStep: (s: XrayStep) => void;
  setCalib: (patch: Partial<PanoramicCalibration>) => void;
  clickTooth: (fdi: number) => void;
  setToothStatus: (fdi: number, status: ToothStatus) => void;
  patchTooth: (fdi: number, patch: Partial<Pick<ToothEstimate, 'rootScale' | 'tiltDeg'>>) => void;
  setGlobal: (key: GlobalParam, v: number) => void;
  /** Merge a neural-model suggestion; marks teeth origin 'model'. */
  applyModel: (params: JawEstimateParams) => void;
  select: (fdi: number | null) => void;
  setBrush: (b: ToothStatus | null) => void;
  reset: () => void;
}

const clamp = (v: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, v));

function withTooth(p: JawEstimateParams, fdi: number, patch: Partial<ToothEstimate>): JawEstimateParams {
  const t = p.teeth[fdi];
  if (!t) return p;
  return { ...p, teeth: { ...p.teeth, [fdi]: { ...t, ...patch, origin: 'manual' } } };
}

export const useXrayEditor = create<XrayEditorState>((set, get) => ({
  step: 'load',
  sessionVersion: 0,
  calib: { ...DEFAULT_CALIBRATION },
  params: defaultEstimate(),
  selectedFdi: null,
  brush: null,

  begin: (sessionVersion, calib = DEFAULT_CALIBRATION, params) =>
    set({ step: 'calibrate', sessionVersion, calib: { ...calib }, params: params ?? defaultEstimate(), selectedFdi: null, brush: null }),
  setStep: (step) => set({ step }),
  setCalib: (patch) => set((s) => ({ calib: normalizeCalibration({ ...s.calib, ...patch }) })),
  clickTooth: (fdi) => {
    const { brush, params } = get();
    const cur = params.teeth[fdi];
    if (!cur) return;
    const status = brush ?? nextStatus(cur.status);
    set({ params: withTooth(params, fdi, { status }), selectedFdi: fdi });
  },
  setToothStatus: (fdi, status) => set((s) => ({ params: withTooth(s.params, fdi, { status }) })),
  patchTooth: (fdi, patch) =>
    set((s) => ({
      params: withTooth(s.params, fdi, {
        ...(patch.rootScale !== undefined && { rootScale: clamp(patch.rootScale, ESTIMATE_LIMITS.rootScale) }),
        ...(patch.tiltDeg !== undefined && { tiltDeg: clamp(patch.tiltDeg, ESTIMATE_LIMITS.tiltDeg) }),
      }),
    })),
  setGlobal: (key, v) => set((s) => ({ params: { ...s.params, [key]: clamp(v, ESTIMATE_LIMITS[key]) } })),
  applyModel: (m) =>
    set((s) => {
      const teeth = { ...s.params.teeth };
      for (const [k, t] of Object.entries(m.teeth)) teeth[Number(k)] = { ...t, origin: 'model' };
      return { params: { ...s.params, archWidth: m.archWidth, archDepth: m.archDepth, boneHeight: m.boneHeight, teeth } };
    }),
  select: (selectedFdi) => set({ selectedFdi }),
  setBrush: (brush) => set({ brush }),
  reset: () =>
    set({ step: 'load', sessionVersion: 0, calib: { ...DEFAULT_CALIBRATION }, params: defaultEstimate(), selectedFdi: null, brush: null }),
}));
