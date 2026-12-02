import { create } from 'zustand';
import type { JawEstimateParams, PanoramicCalibration, ToothEstimate, ToothStatus } from '@/types/xray';
import { defaultEstimate, ESTIMATE_LIMITS } from '@/data/defaultEstimate';
import { DEFAULT_CALIBRATION, normalizeCalibration } from '@/engines/xray/calibration';

/**
 * Editor state of the X-ray → 3D flow. In memory only; survives navigation to
 * the workspace and back ("Edit estimate"), not a page reload.
 */

export type XrayStep = 'load' | 'calibrate' | 'annotate' | 'result';
export const XRAY_STEPS: XrayStep[] = ['load', 'calibrate', 'annotate', 'result'];
export type GlobalParam = 'archWidth' | 'archDepth' | 'boneHeight';

/** Brush keys 1–4 in this order. */
export const BRUSHES: ToothStatus[] = ['present', 'missing', 'implant', 'crown'];
export const DEFAULT_BRUSH: ToothStatus = 'missing';
const HISTORY_LIMIT = 60;
/** Slider drags within this window are one undo step. */
const COALESCE_MS = 600;

export interface LastChange {
  fdi: number;
  status: ToothStatus;
  nonce: number;
}

interface XrayEditorState {
  step: XrayStep;
  /** xraySession version the editor was started for */
  sessionVersion: number;
  calib: PanoramicCalibration;
  params: JawEstimateParams;
  selectedFdi: number | null;
  /** Status a click on a tooth paints. Clicking a tooth that already has it restores "present". */
  brush: ToothStatus;
  /** Undo stack of previous params (newest last). */
  past: JawEstimateParams[];
  /** Last status change by a click, for the "46 → implant" feedback card. */
  lastChange: LastChange | null;

  /** `params` prefills the annotation. */
  begin: (sessionVersion: number, calib?: PanoramicCalibration, params?: JawEstimateParams) => void;
  setStep: (s: XrayStep) => void;
  setCalib: (patch: Partial<PanoramicCalibration>) => void;
  clickTooth: (fdi: number) => void;
  setToothStatus: (fdi: number, status: ToothStatus) => void;
  patchTooth: (fdi: number, patch: Partial<Pick<ToothEstimate, 'rootScale' | 'tiltDeg'>>) => void;
  setGlobal: (key: GlobalParam, v: number) => void;
  /** Replace all tooth statuses at once (e.g. "fill as on the sample"); one undo step. */
  applyStatuses: (params: JawEstimateParams) => void;
  /** Merge a neural-model suggestion; marks teeth origin 'model'. */
  applyModel: (params: JawEstimateParams) => void;
  undo: () => void;
  select: (fdi: number | null) => void;
  setBrush: (b: ToothStatus) => void;
  reset: () => void;
}

const clamp = (v: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, v));

function withTooth(p: JawEstimateParams, fdi: number, patch: Partial<ToothEstimate>): JawEstimateParams {
  const t = p.teeth[fdi];
  if (!t) return p;
  return { ...p, teeth: { ...p.teeth, [fdi]: { ...t, ...patch, origin: 'manual' } } };
}

let lastPush = { key: '', at: 0 };
let nonce = 0;

/** History push; `key` coalesces rapid edits of the same control into one step. */
function pushed(past: JawEstimateParams[], prev: JawEstimateParams, key?: string): JawEstimateParams[] {
  const now = Date.now();
  if (key && lastPush.key === key && now - lastPush.at < COALESCE_MS) {
    lastPush.at = now;
    return past;
  }
  lastPush = { key: key ?? '', at: now };
  const next = [...past, prev];
  return next.length > HISTORY_LIMIT ? next.slice(next.length - HISTORY_LIMIT) : next;
}

const initial = () => ({
  step: 'load' as XrayStep,
  sessionVersion: 0,
  calib: { ...DEFAULT_CALIBRATION },
  params: defaultEstimate(),
  selectedFdi: null,
  brush: DEFAULT_BRUSH,
  past: [] as JawEstimateParams[],
  lastChange: null,
});

export const useXrayEditor = create<XrayEditorState>((set, get) => ({
  ...initial(),

  begin: (sessionVersion, calib = DEFAULT_CALIBRATION, params) =>
    set({
      ...initial(),
      step: 'calibrate',
      sessionVersion,
      calib: { ...calib },
      params: params ?? defaultEstimate(),
    }),
  setStep: (step) => set({ step }),
  setCalib: (patch) => set((s) => ({ calib: normalizeCalibration({ ...s.calib, ...patch }) })),
  clickTooth: (fdi) => {
    const { brush, params, past } = get();
    const cur = params.teeth[fdi];
    if (!cur) return;
    const status: ToothStatus = cur.status === brush ? 'present' : brush;
    set({
      params: withTooth(params, fdi, { status }),
      past: pushed(past, params),
      selectedFdi: fdi,
      lastChange: { fdi, status, nonce: ++nonce },
    });
  },
  setToothStatus: (fdi, status) =>
    set((s) => {
      if (s.params.teeth[fdi]?.status === status) return s;
      return {
        params: withTooth(s.params, fdi, { status }),
        past: pushed(s.past, s.params),
        lastChange: { fdi, status, nonce: ++nonce },
      };
    }),
  patchTooth: (fdi, patch) =>
    set((s) => ({
      past: pushed(s.past, s.params, `tooth:${fdi}:${Object.keys(patch).join(',')}`),
      params: withTooth(s.params, fdi, {
        ...(patch.rootScale !== undefined && { rootScale: clamp(patch.rootScale, ESTIMATE_LIMITS.rootScale) }),
        ...(patch.tiltDeg !== undefined && { tiltDeg: clamp(patch.tiltDeg, ESTIMATE_LIMITS.tiltDeg) }),
      }),
    })),
  setGlobal: (key, v) =>
    set((s) => ({ past: pushed(s.past, s.params, `global:${key}`), params: { ...s.params, [key]: clamp(v, ESTIMATE_LIMITS[key]) } })),
  applyStatuses: (src) =>
    set((s) => {
      const teeth = { ...s.params.teeth };
      for (const [k, t] of Object.entries(src.teeth)) {
        const cur = teeth[Number(k)];
        if (cur && cur.status !== t.status) teeth[Number(k)] = { ...cur, status: t.status, origin: 'manual' };
      }
      return { past: pushed(s.past, s.params), params: { ...s.params, teeth }, lastChange: null };
    }),
  applyModel: (m) =>
    set((s) => {
      const teeth = { ...s.params.teeth };
      for (const [k, t] of Object.entries(m.teeth)) teeth[Number(k)] = { ...t, origin: 'model' };
      return {
        past: pushed(s.past, s.params),
        params: { ...s.params, archWidth: m.archWidth, archDepth: m.archDepth, boneHeight: m.boneHeight, teeth },
      };
    }),
  undo: () =>
    set((s) => {
      if (!s.past.length) return s;
      lastPush = { key: '', at: 0 };
      return { params: s.past[s.past.length - 1], past: s.past.slice(0, -1), lastChange: null };
    }),
  select: (selectedFdi) => {
    if (get().selectedFdi !== selectedFdi) set({ selectedFdi });
  },
  setBrush: (brush) => set({ brush }),
  reset: () => set(initial()),
}));
