import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NeuralOnnxProvider } from '@/engines/xray/NeuralOnnxProvider';
import { validateManifest, type XrayModelManifest } from '@/engines/xray/neural/manifest';
import {
  assignTeeth,
  buildParams,
  computeCrop,
  decodeOutputs,
  estimateRootScale,
  imageBoxToModel,
  letterbox,
  modelBoxToImage,
  type Box,
  type Detection,
} from '@/engines/xray/neural/processing';
import type { PanoramicCalibration } from '@/types/xray';

const shipped = JSON.parse(readFileSync(join(process.cwd(), 'public', 'models', 'xray', 'manifest.json'), 'utf8')) as XrayModelManifest;
const trained: XrayModelManifest = { ...shipped, status: 'trained' };
const calib: PanoramicCalibration = { left: 0.1, right: 0.9, occlusalY: 0.5, upperApexY: 0.2, lowerApexY: 0.8 };

function mockFetch(routes: Record<string, { status?: number; body?: unknown; type?: string }>) {
  const fn = vi.fn(async (url: string) => {
    const r = routes[url];
    if (!r) return new Response('<!doctype html>', { status: 200, headers: { 'content-type': 'text/html' } });
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), {
      status: r.status ?? 200,
      headers: { 'content-type': r.type ?? 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe('neural manifest', () => {
  it('shipped manifest is valid and honestly not trained', () => {
    expect(validateManifest(shipped)).toBeNull();
    expect(shipped.status).toBe('not-trained');
    expect(shipped.trainedOn).toBeNull();
    expect(shipped.license).toBeNull();
    expect(shipped.labels.fdi).toHaveLength(32);
  });
  it('rejects garbage', () => {
    expect(validateManifest({ schemaVersion: 1 })).not.toBeNull();
    expect(validateManifest({ ...shipped, model: '../evil.onnx' })).not.toBeNull();
  });
});

describe('NeuralOnnxProvider.availability', () => {
  it('noModel when manifest says not-trained', async () => {
    mockFetch({ '/models/xray/manifest.json': { body: shipped }, '/models/xray/teeth-detector.onnx': { type: 'application/octet-stream' } });
    expect(await new NeuralOnnxProvider().availability()).toBe('neural.unavailable.noModel');
  });
  it('noModel when the model file is missing (404)', async () => {
    mockFetch({ '/models/xray/manifest.json': { body: trained }, '/models/xray/teeth-detector.onnx': { status: 404 } });
    expect(await new NeuralOnnxProvider().availability()).toBe('neural.unavailable.noModel');
  });
  it('noModel when the dev server falls back to index.html', async () => {
    mockFetch({ '/models/xray/manifest.json': { body: trained } });
    expect(await new NeuralOnnxProvider().availability()).toBe('neural.unavailable.noModel');
  });
  it('noModel when manifest is missing', async () => {
    mockFetch({});
    expect(await new NeuralOnnxProvider().availability()).toBe('neural.unavailable.noModel');
  });
  it('available when trained manifest and model file exist', async () => {
    mockFetch({ '/models/xray/manifest.json': { body: trained }, '/models/xray/teeth-detector.onnx': { type: 'application/octet-stream' } });
    expect(await new NeuralOnnxProvider().availability()).toBeNull();
  });
  it('estimate refuses to fake output without a model', async () => {
    mockFetch({ '/models/xray/manifest.json': { body: shipped } });
    await expect(new NeuralOnnxProvider().estimate({} as HTMLImageElement, calib)).rejects.toThrow('neural.unavailable.noModel');
  });
  it('estimate honours an aborted signal', async () => {
    const ac = new AbortController();
    ac.abort();
    await expect(new NeuralOnnxProvider().estimate({} as HTMLImageElement, calib, ac.signal)).rejects.toBeDefined();
  });
});

describe('letterbox math', () => {
  it('round-trips image ↔ model coordinates', () => {
    const imgW = 2800, imgH = 1400;
    const crop = computeCrop(calib, imgW, imgH, 'calibration', 0.08);
    const lb = letterbox(crop.w, crop.h, 640);
    expect(lb.newW).toBeLessThanOrEqual(640);
    expect(lb.newH).toBeLessThanOrEqual(640);
    const box: Box = [0.3, 0.25, 0.35, 0.5];
    const back = modelBoxToImage(imageBoxToModel(box, lb, crop, imgW, imgH), lb, crop, imgW, imgH);
    back.forEach((v, i) => expect(v).toBeCloseTo(box[i], 5));
  });
  it('crop none covers the full image', () => {
    expect(computeCrop(calib, 100, 50, 'none', 0)).toEqual({ x: 0, y: 0, w: 100, h: 50 });
  });
});

describe('postprocess', () => {
  const nS = shipped.labels.statuses.length;
  const idx = (fdi: number) => shipped.labels.fdi.indexOf(fdi);
  it('decodes a synthetic tensor into FDI → status', () => {
    // 11 present, 36 implant, duplicate weaker 11 overlapping, one below threshold (21 crown)
    const boxes = new Float32Array([0.48, 0.2, 0.52, 0.5, 0.7, 0.5, 0.76, 0.8, 0.481, 0.2, 0.521, 0.5, 0.53, 0.2, 0.57, 0.5]);
    const scores = new Float32Array([0.9, 0.8, 0.6, 0.3]);
    const labels = new BigInt64Array([BigInt(idx(11) * nS + 0), BigInt(idx(36) * nS + 2), BigInt(idx(11) * nS + 0), BigInt(idx(21) * nS + 3)]);
    const raw = decodeOutputs(boxes, scores, labels, shipped);
    expect(raw).toHaveLength(3);
    const assigned = assignTeeth(raw as Detection[], 0.5);
    expect(assigned.size).toBe(2);
    expect(assigned.get(11)?.score).toBeCloseTo(0.9);
    expect(assigned.get(36)?.status).toBe('implant');

    const p = buildParams(assigned, calib, false);
    expect(p.teeth[11]).toMatchObject({ status: 'present', origin: 'model', tiltDeg: 0 });
    expect(p.teeth[36]).toMatchObject({ status: 'implant', origin: 'model' });
    expect(p.teeth[21]).toMatchObject({ status: 'present', origin: 'template' });
    const p2 = buildParams(assigned, calib, true);
    expect(p2.teeth[21]).toMatchObject({ status: 'missing', origin: 'model' });
  });
});

describe('rootScale', () => {
  it('is relative to the calibrated span and clamped', () => {
    expect(estimateRootScale([0, 0.2, 0.1, 0.5], 11, calib)).toBeCloseTo(1); // full upper span
    expect(estimateRootScale([0, 0.5, 0.1, 0.62], 36, calib)).toBeCloseTo(0.6); // 0.4 → clamped
    expect(estimateRootScale([0, 0, 0.1, 0.9], 11, calib)).toBeCloseTo(1.4); // 3.0 → clamped
  });
});
