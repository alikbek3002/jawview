/**
 * Model manifest for the panoramic tooth detector (`public/models/xray/manifest.json`).
 *
 * The manifest is the single contract between the Python exporter
 * (`research/xray2d3d/export_onnx.py`) and the browser provider. Both sides must agree on:
 *
 * INPUT  `input` float32 [1, 3, S, S]  — RGB (grayscale replicated), letterboxed, normalised
 *                                        as (pixel/255 - mean[c]) / std[c].
 * OUTPUT `boxes`  float32 [N, 4]  — xyxy, normalised 0..1 to the S×S letterboxed input
 *        `scores` float32 [N]     — confidence 0..1
 *        `labels` int64/int32 [N] — 0-based class = fdiIndex * statuses.length + statusIndex,
 *                                   fdiIndex into `labels.fdi`, statusIndex into `labels.statuses`.
 *                                   (No background class: the export wrapper removes it.)
 */
import type { ToothStatus } from '@/types/xray';

export const MANIFEST_SCHEMA_VERSION = 1;

export interface XrayModelManifest {
  schemaVersion: number;
  task: 'panoramic-tooth-detection';
  /** File name relative to the manifest folder */
  model: string;
  /** Only 'trained' models are ever run. */
  status: 'not-trained' | 'trained';
  input: {
    name: string;
    size: number;
    mean: [number, number, number];
    std: [number, number, number];
    /** 'calibration' = crop to the doctor's calibration lines (plus margin) before letterboxing */
    crop: 'calibration' | 'none';
    /** Extra margin around the calibration rectangle, as a fraction of its width/height */
    cropMargin: number;
    /** Letterbox padding value in 0..255 pixel space */
    padValue: number;
  };
  output: { boxes: string; scores: string; labels: string; boxFormat: 'xyxy-normalised' };
  labels: {
    encoding: 'fdi_index*num_statuses+status_index';
    fdi: number[];
    statuses: ToothStatus[];
    /** true only if the model was trained to put boxes on gaps (status 'missing') */
    detectsAbsence: boolean;
  };
  thresholds: { score: number; iou: number };
  trainedOn: string | null;
  license: string | null;
  metrics: Record<string, number> | null;
  note?: string;
}

/** Validate an untrusted JSON object. Returns an error string or null. */
export function validateManifest(m: unknown): string | null {
  if (!m || typeof m !== 'object') return 'not an object';
  const x = m as Partial<XrayModelManifest>;
  if (x.schemaVersion !== MANIFEST_SCHEMA_VERSION) return 'schemaVersion';
  if (typeof x.model !== 'string' || !/^[\w.-]+\.onnx$/.test(x.model)) return 'model';
  if (x.status !== 'trained' && x.status !== 'not-trained') return 'status';
  const i = x.input;
  if (!i || !(i.size > 0) || i.mean?.length !== 3 || i.std?.length !== 3 || i.std.some((s) => !(s > 0))) return 'input';
  if (!x.output?.boxes || !x.output.scores || !x.output.labels) return 'output';
  const l = x.labels;
  if (!l || !Array.isArray(l.fdi) || !Array.isArray(l.statuses) || l.fdi.length === 0 || l.statuses.length === 0) return 'labels';
  if (!x.thresholds) return 'thresholds';
  return null;
}
