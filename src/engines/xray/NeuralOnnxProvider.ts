/**
 * Neural estimator: panoramic (OPG) → tooth detector (ONNX, in the browser) → JawEstimateParams.
 *
 * Runs ONLY when `public/models/xray/manifest.json` says `status: "trained"` and the referenced
 * .onnx file is really served. We ship no weights; until a trained model is dropped in,
 * availability() returns `neural.unavailable.noModel` and the UI must use the manual provider.
 * Nothing leaves the browser: the image is processed locally.
 */
import type { JawEstimateParams, PanoramicCalibration, XrayEstimationProvider } from '@/types/xray';
import { validateManifest, type XrayModelManifest } from './neural/manifest';
import {
  assignTeeth,
  buildParams,
  computeCrop,
  decodeOutputs,
  letterbox,
  modelBoxToImage,
  rgbaToTensor,
  type Detection,
} from './neural/processing';

const BASE = '/models/xray/';
const MANIFEST_URL = `${BASE}manifest.json`;

type ImageSource = ImageBitmap | HTMLImageElement;

class NeuralUnavailableError extends Error {
  readonly i18nKey: string;
  constructor(i18nKey: string, cause?: unknown) {
    super(i18nKey, { cause });
    this.i18nKey = i18nKey;
  }
}

function abortIfNeeded(signal?: AbortSignal) {
  if (signal?.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError');
}

/** Dev servers answer unknown paths with index.html (200) — treat HTML as "not there". */
function looksLikeRealFile(res: Response): boolean {
  if (!res.ok) return false;
  const ct = res.headers.get('content-type') ?? '';
  return !ct.includes('text/html');
}

export class NeuralOnnxProvider implements XrayEstimationProvider {
  id = 'neural-onnx' as const;
  private manifest: XrayModelManifest | null = null;
  private session: Promise<import('./neural/ortRuntime').InferenceSession> | null = null;

  private async loadManifest(signal?: AbortSignal): Promise<XrayModelManifest | null> {
    if (this.manifest) return this.manifest;
    const res = await fetch(MANIFEST_URL, { cache: 'no-cache', signal });
    if (!looksLikeRealFile(res)) return null;
    const json: unknown = await res.json();
    if (validateManifest(json) !== null) return null;
    const m = json as XrayModelManifest;
    if (m.status === 'trained') this.manifest = m; // re-check later if the model is not there yet
    return m;
  }

  async availability(): Promise<string | null> {
    if (typeof WebAssembly === 'undefined') return 'neural.unavailable.noWebgpuWasm';
    try {
      const m = await this.loadManifest();
      if (!m || m.status !== 'trained') return 'neural.unavailable.noModel';
      const res = await fetch(BASE + m.model, { method: 'HEAD', cache: 'no-cache' });
      if (!looksLikeRealFile(res)) return 'neural.unavailable.noModel';
      return null;
    } catch {
      return 'neural.unavailable.noModel';
    }
  }

  async estimate(
    image: ImageSource,
    calib: PanoramicCalibration,
    signal?: AbortSignal,
  ): Promise<{
    params: JawEstimateParams;
    detections?: Array<{ fdi: number; box: [number, number, number, number]; score: number }>;
    isModelOutput: boolean;
  }> {
    abortIfNeeded(signal);
    const reason = await this.availability();
    if (reason) throw new NeuralUnavailableError(reason);
    const m = this.manifest;
    if (!m) throw new NeuralUnavailableError('neural.unavailable.noModel');
    abortIfNeeded(signal);

    let rt: typeof import('./neural/ortRuntime');
    let session: import('./neural/ortRuntime').InferenceSession;
    try {
      rt = await import('./neural/ortRuntime');
      this.session ??= (async () => {
        const res = await fetch(BASE + m.model, { signal });
        if (!looksLikeRealFile(res)) throw new Error('model fetch failed');
        return rt.createSession(await res.arrayBuffer());
      })();
      session = await this.session;
    } catch (e) {
      this.session = null;
      abortIfNeeded(signal);
      throw new NeuralUnavailableError('neural.unavailable.loadFailed', e);
    }
    abortIfNeeded(signal);

    // --- preprocess: crop → letterbox → grayscale×3 → normalise
    const imgW = 'naturalWidth' in image ? image.naturalWidth : image.width;
    const imgH = 'naturalHeight' in image ? image.naturalHeight : image.height;
    const S = m.input.size;
    const crop = computeCrop(calib, imgW, imgH, m.input.crop, m.input.cropMargin);
    const lb = letterbox(crop.w, crop.h, S);
    const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(S, S) : Object.assign(document.createElement('canvas'), { width: S, height: S });
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
    if (!ctx) throw new NeuralUnavailableError('neural.unavailable.loadFailed');
    const pad = m.input.padValue;
    ctx.fillStyle = `rgb(${pad},${pad},${pad})`;
    ctx.fillRect(0, 0, S, S);
    ctx.drawImage(image, crop.x, crop.y, crop.w, crop.h, lb.padX, lb.padY, lb.newW, lb.newH);
    const tensorData = rgbaToTensor(ctx.getImageData(0, 0, S, S).data, S, m.input.mean, m.input.std);

    // --- run
    const out = await session.run({ [m.input.name]: rt.makeInput(tensorData, S) });
    abortIfNeeded(signal);
    const boxes = out[m.output.boxes]?.data as ArrayLike<number> | undefined;
    const scores = out[m.output.scores]?.data as ArrayLike<number> | undefined;
    const labels = out[m.output.labels]?.data as ArrayLike<number | bigint> | undefined;
    if (!boxes || !scores || !labels) throw new NeuralUnavailableError('neural.unavailable.loadFailed');

    // --- postprocess
    const dets: Detection[] = decodeOutputs(boxes, scores, labels, m).map((d) => ({
      ...d,
      box: modelBoxToImage(d.box, lb, crop, imgW, imgH),
    }));
    const assigned = assignTeeth(dets, m.thresholds.iou);
    const params = buildParams(assigned, calib, m.labels.detectsAbsence);
    const detections = [...assigned.values()].map((d) => ({ fdi: d.fdi, box: d.box, score: d.score }));
    return { params, detections, isModelOutput: true };
  }
}

export { NeuralUnavailableError };
