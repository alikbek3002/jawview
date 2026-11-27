/**
 * Pure pre/post-processing for the panoramic tooth detector. No ONNX Runtime, no DOM —
 * everything here is unit-testable in Node. Coordinates:
 *   - "image"  : normalised 0..1 over the full panoramic
 *   - "crop"   : pixel rectangle of the panoramic fed to the model
 *   - "model"  : normalised 0..1 over the S×S letterboxed model input
 */
import type { JawEstimateParams, PanoramicCalibration, ToothEstimate, ToothStatus } from '@/types/xray';
import { defaultEstimate, ESTIMATE_LIMITS } from '@/data/defaultEstimate';
import type { XrayModelManifest } from './manifest';

export type Box = [number, number, number, number]; // x1, y1, x2, y2

export interface PixelRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Letterbox {
  size: number;
  scale: number; // crop px → model px
  padX: number; // model px
  padY: number;
  newW: number; // scaled content size in model px
  newH: number;
}

export interface Detection {
  box: Box; // image-normalised
  score: number;
  fdi: number;
  status: ToothStatus;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Pixel rectangle of the panoramic to feed the model. */
export function computeCrop(
  calib: PanoramicCalibration,
  imgW: number,
  imgH: number,
  mode: 'calibration' | 'none',
  margin: number,
): PixelRect {
  if (mode === 'none') return { x: 0, y: 0, w: imgW, h: imgH };
  const l = Math.min(calib.left, calib.right);
  const r = Math.max(calib.left, calib.right);
  const t = Math.min(calib.upperApexY, calib.lowerApexY);
  const b = Math.max(calib.upperApexY, calib.lowerApexY);
  const mx = (r - l) * margin;
  const my = (b - t) * margin;
  const x1 = Math.floor(clamp(l - mx, 0, 1) * imgW);
  const y1 = Math.floor(clamp(t - my, 0, 1) * imgH);
  const x2 = Math.ceil(clamp(r + mx, 0, 1) * imgW);
  const y2 = Math.ceil(clamp(b + my, 0, 1) * imgH);
  return { x: x1, y: y1, w: Math.max(1, x2 - x1), h: Math.max(1, y2 - y1) };
}

/** Fit a w×h crop into an S×S square keeping aspect ratio, centred (YOLO-style letterbox). */
export function letterbox(w: number, h: number, size: number): Letterbox {
  const scale = Math.min(size / w, size / h);
  const newW = Math.round(w * scale);
  const newH = Math.round(h * scale);
  return { size, scale, padX: Math.floor((size - newW) / 2), padY: Math.floor((size - newH) / 2), newW, newH };
}

/** Model-normalised box → image-normalised box. */
export function modelBoxToImage(box: Box, lb: Letterbox, crop: PixelRect, imgW: number, imgH: number): Box {
  const conv = (v: number, pad: number, off: number, full: number) =>
    clamp((((v * lb.size - pad) / lb.scale) + off) / full, 0, 1);
  return [
    conv(box[0], lb.padX, crop.x, imgW),
    conv(box[1], lb.padY, crop.y, imgH),
    conv(box[2], lb.padX, crop.x, imgW),
    conv(box[3], lb.padY, crop.y, imgH),
  ];
}

/** Image-normalised box → model-normalised box (inverse of modelBoxToImage, used in tests). */
export function imageBoxToModel(box: Box, lb: Letterbox, crop: PixelRect, imgW: number, imgH: number): Box {
  const conv = (v: number, pad: number, off: number, full: number) => ((v * full - off) * lb.scale + pad) / lb.size;
  return [
    conv(box[0], lb.padX, crop.x, imgW),
    conv(box[1], lb.padY, crop.y, imgH),
    conv(box[2], lb.padX, crop.x, imgW),
    conv(box[3], lb.padY, crop.y, imgH),
  ];
}

/**
 * RGBA pixels of the already letterboxed S×S canvas → CHW float32 tensor data.
 * Grayscale is computed (panoramics are monochrome) and replicated to 3 channels.
 */
export function rgbaToTensor(rgba: Uint8ClampedArray, size: number, mean: readonly number[], std: readonly number[]): Float32Array {
  const plane = size * size;
  const out = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    const g = (0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2]) / 255;
    out[i] = (g - mean[0]) / std[0];
    out[plane + i] = (g - mean[1]) / std[1];
    out[2 * plane + i] = (g - mean[2]) / std[2];
  }
  return out;
}

export function iou(a: Box, b: Box): number {
  const ix = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
  const iy = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const inter = ix * iy;
  const ua = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter;
  return ua > 0 ? inter / ua : 0;
}

/** Greedy class-agnostic NMS. Returns kept indices, best score first. */
export function nms(boxes: Box[], scores: number[], iouThr: number): number[] {
  const order = scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a]);
  const keep: number[] = [];
  for (const i of order) {
    if (keep.every((k) => iou(boxes[i], boxes[k]) <= iouThr)) keep.push(i);
  }
  return keep;
}

/** Decode raw output tensors (see manifest.ts) into model-space detections above threshold. */
export function decodeOutputs(
  boxesFlat: ArrayLike<number>,
  scores: ArrayLike<number>,
  labels: ArrayLike<number | bigint>,
  manifest: Pick<XrayModelManifest, 'labels' | 'thresholds'>,
): Array<{ box: Box; score: number; fdi: number; status: ToothStatus }> {
  const { fdi: fdiList, statuses } = manifest.labels;
  const nS = statuses.length;
  const res: Array<{ box: Box; score: number; fdi: number; status: ToothStatus }> = [];
  for (let i = 0; i < scores.length; i++) {
    const score = Number(scores[i]);
    if (!(score >= manifest.thresholds.score)) continue;
    const label = Number(labels[i]);
    const fi = Math.floor(label / nS);
    const si = label % nS;
    if (!Number.isInteger(label) || label < 0 || fi >= fdiList.length) continue;
    const box: Box = [Number(boxesFlat[i * 4]), Number(boxesFlat[i * 4 + 1]), Number(boxesFlat[i * 4 + 2]), Number(boxesFlat[i * 4 + 3])];
    if (!(box[2] > box[0] && box[3] > box[1])) continue;
    res.push({ box, score, fdi: fdiList[fi], status: statuses[si] });
  }
  return res;
}

/** Keep the single best detection per FDI after class-agnostic NMS (one box = one tooth). */
export function assignTeeth(dets: Detection[], iouThr: number): Map<number, Detection> {
  const keep = nms(dets.map((d) => d.box), dets.map((d) => d.score), iouThr);
  const best = new Map<number, Detection>();
  for (const k of keep) {
    const d = dets[k];
    const prev = best.get(d.fdi);
    if (!prev || d.score > prev.score) best.set(d.fdi, d);
  }
  return best;
}

const isUpper = (fdi: number) => fdi < 30;

/**
 * Rough root-length multiplier from the detected box height vs the calibrated
 * occlusal→apex span of that arch. Crown+root vs crown+root, so 1.0 = template.
 * Panoramic vertical magnification varies — this is a hint, never a measurement.
 */
export function estimateRootScale(box: Box, fdi: number, calib: PanoramicCalibration): number {
  const span = isUpper(fdi) ? calib.occlusalY - calib.upperApexY : calib.lowerApexY - calib.occlusalY;
  const [lo, hi] = ESTIMATE_LIMITS.rootScale;
  if (!(Math.abs(span) > 1e-6)) return 1;
  const r = (box[3] - box[1]) / Math.abs(span);
  return Math.round(clamp(r, lo, hi) * 100) / 100;
}

/** Build JawEstimateParams from per-FDI detections. */
export function buildParams(
  assigned: Map<number, Detection>,
  calib: PanoramicCalibration,
  detectsAbsence: boolean,
): JawEstimateParams {
  const params = defaultEstimate();
  for (const fdi of Object.keys(params.teeth).map(Number)) {
    const d = assigned.get(fdi);
    let t: ToothEstimate;
    if (d) {
      t = {
        fdi,
        status: d.status,
        rootScale: d.status === 'missing' ? 1 : estimateRootScale(d.box, fdi, calib),
        tiltDeg: 0, // box aspect does not give reliable tilt — left at template
        origin: 'model',
      };
    } else if (detectsAbsence) {
      // model is trained to see teeth; no confident box = model says absent
      t = { fdi, status: 'missing', rootScale: 1, tiltDeg: 0, origin: 'model' };
    } else {
      t = { ...params.teeth[fdi], origin: 'template' };
    }
    params.teeth[fdi] = t;
  }
  return params;
}
