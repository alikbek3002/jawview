import type { JawEstimateParams, PanoramicCalibration } from '@/types/xray';
import { defaultEstimate } from '@/data/defaultEstimate';
import { toothKind } from '@/data/demoAnatomy';
import { DEFAULT_CALIBRATION, toothCell } from './calibration';

/**
 * SYNTHETIC panoramic radiograph for demos. We have no licensed real X-rays,
 * so the sample is drawn procedurally. It is watermarked and must never be
 * presented as patient data.
 */

export const SAMPLE_WIDTH = 1600;
export const SAMPLE_HEIGHT = 800;
export const SAMPLE_FILE_NAME = 'synthetic-panoramic-sample.png';
export const SAMPLE_CALIBRATION: PanoramicCalibration = { ...DEFAULT_CALIBRATION };

/** What the sample shows: 2 missing teeth, 1 implant, 1 crown. */
export function sampleEstimate(): JawEstimateParams {
  const p = defaultEstimate();
  p.teeth[25] = { ...p.teeth[25], status: 'missing', origin: 'manual' };
  p.teeth[47] = { ...p.teeth[47], status: 'missing', origin: 'manual' };
  p.teeth[46] = { ...p.teeth[46], status: 'implant', origin: 'manual' };
  p.teeth[16] = { ...p.teeth[16], status: 'crown', origin: 'manual' };
  p.teeth[33] = { ...p.teeth[33], tiltDeg: 8, origin: 'manual' };
  p.teeth[13] = { ...p.teeth[13], rootScale: 1.15, origin: 'manual' };
  return p;
}

/** Small deterministic PRNG so the sample looks the same every time. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const gray = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;

export function drawSyntheticPanoramic(
  ctx: CanvasRenderingContext2D,
  params: JawEstimateParams = sampleEstimate(),
  calib: PanoramicCalibration = SAMPLE_CALIBRATION,
  W = SAMPLE_WIDTH,
  H = SAMPLE_HEIGHT,
) {
  const rand = rng(7);
  ctx.save();
  ctx.fillStyle = '#060606';
  ctx.fillRect(0, 0, W, H);

  // Soft tissue glow
  const glow = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.1, W / 2, H * 0.5, W * 0.55);
  glow.addColorStop(0, gray(46));
  glow.addColorStop(1, gray(8));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Smile curve: ends of the occlusal line sit higher than the middle
  const half = (calib.right - calib.left) / 2;
  const occ = (xn: number) => {
    const u = (xn - 0.5) / half;
    return calib.occlusalY + 0.025 - 0.05 * u * u;
  };

  // Mandible body + rami + condyles
  ctx.filter = 'blur(8px)';
  ctx.fillStyle = gray(68);
  ctx.beginPath();
  ctx.moveTo(W * 0.055, H * 0.2);
  ctx.quadraticCurveTo(W * 0.05, H * 0.07, W * 0.09, H * 0.07);
  ctx.quadraticCurveTo(W * 0.125, H * 0.09, W * 0.115, H * 0.22);
  ctx.lineTo(W * 0.14, H * 0.48);
  ctx.quadraticCurveTo(W * 0.5, H * 0.6, W * 0.86, H * 0.48);
  ctx.lineTo(W * 0.885, H * 0.22);
  ctx.quadraticCurveTo(W * 0.875, H * 0.09, W * 0.91, H * 0.07);
  ctx.quadraticCurveTo(W * 0.95, H * 0.07, W * 0.945, H * 0.2);
  ctx.lineTo(W * 0.925, H * 0.64);
  ctx.quadraticCurveTo(W * 0.86, H * 0.9, W * 0.5, H * 0.95);
  ctx.quadraticCurveTo(W * 0.14, H * 0.9, W * 0.075, H * 0.64);
  ctx.closePath();
  ctx.fill();
  // Cortical lower border
  ctx.strokeStyle = gray(125);
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(W * 0.075, H * 0.64);
  ctx.quadraticCurveTo(W * 0.14, H * 0.9, W * 0.5, H * 0.95);
  ctx.quadraticCurveTo(W * 0.86, H * 0.9, W * 0.925, H * 0.64);
  ctx.stroke();
  // Maxilla
  ctx.fillStyle = gray(60);
  ctx.beginPath();
  ctx.moveTo(W * 0.13, H * 0.52);
  ctx.quadraticCurveTo(W * 0.5, H * 0.02, W * 0.87, H * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = gray(90, 0.7);
  ctx.fillRect(W * 0.2, H * 0.13, W * 0.6, H * 0.035); // hard palate
  ctx.fillStyle = gray(18, 0.8);
  ctx.beginPath();
  ctx.ellipse(W * 0.32, H * 0.12, W * 0.09, H * 0.06, 0, 0, Math.PI * 2); // sinus
  ctx.ellipse(W * 0.68, H * 0.12, W * 0.09, H * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.filter = 'none';

  // Teeth
  for (const t of Object.values(params.teeth)) {
    const c = toothCell(calib, t.fdi);
    if (!c) continue;
    const upper = Math.floor(t.fdi / 10) <= 2;
    const cxN = c.x + c.w / 2;
    const cx = cxN * W;
    const occY = occ(cxN) * H;
    const tw = c.w * W * 0.8;
    const apex = upper ? calib.upperApexY : calib.lowerApexY;
    const full = Math.abs(apex * H - occY) - 6;
    const crownH = Math.min(full * 0.34, tw * 1.05);
    const rootLen = (full - crownH) * t.rootScale;
    const dir = upper ? -1 : 1; // from the occlusal plane towards the apex
    const y0 = occY + dir * 3;
    if (t.status === 'missing') {
      ctx.fillStyle = gray(30, 0.55); // healed ridge, slightly radiolucent
      ctx.fillRect(cx - tw / 2, upper ? y0 - full * 0.5 : y0, tw, full * 0.5);
      continue;
    }
    ctx.save();
    ctx.translate(cx, y0);
    ctx.rotate((dir * t.tiltDeg * Math.PI) / 180);
    if (t.status === 'implant') {
      const iw = tw * 0.4;
      const len = rootLen * 0.95;
      ctx.fillStyle = gray(250);
      ctx.fillRect(-iw / 2, upper ? -(crownH + len) : crownH, iw, len);
      ctx.strokeStyle = gray(255);
      ctx.lineWidth = 3;
      for (let k = crownH + 8; k < crownH + len - 4; k += 11) {
        ctx.beginPath();
        ctx.moveTo(-iw / 2 - 5, dir * k);
        ctx.lineTo(iw / 2 + 5, dir * (k + 5));
        ctx.stroke();
      }
      ctx.fillStyle = gray(240);
      ctx.beginPath();
      ctx.roundRect(-tw / 2, upper ? -crownH : 0, tw, crownH, 6);
      ctx.fill();
      ctx.restore();
      continue;
    }
    const roots = toothKind(t.fdi) === 'molar' ? [-tw * 0.24, tw * 0.24] : [0];
    for (const rx of roots) {
      const rw = roots.length > 1 ? tw * 0.36 : tw * 0.52;
      const grad = ctx.createLinearGradient(0, dir * crownH, 0, dir * (crownH + rootLen));
      grad.addColorStop(0, gray(175));
      grad.addColorStop(1, gray(105));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(rx - rw / 2, dir * crownH * 0.85);
      ctx.lineTo(rx + rw / 2, dir * crownH * 0.85);
      ctx.lineTo(rx + rw * 0.12, dir * (crownH + rootLen));
      ctx.lineTo(rx - rw * 0.12, dir * (crownH + rootLen));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = gray(70, 0.8); // canal
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx, dir * crownH * 0.7);
      ctx.lineTo(rx, dir * (crownH + rootLen * 0.95));
      ctx.stroke();
    }
    ctx.fillStyle = t.status === 'crown' ? gray(255) : gray(222);
    ctx.beginPath();
    ctx.roundRect(-tw / 2, upper ? -crownH : 0, tw, crownH, 7);
    ctx.fill();
    if (t.status !== 'crown') {
      ctx.fillStyle = gray(150, 0.55); // pulp chamber
      ctx.beginPath();
      ctx.ellipse(0, dir * crownH * 0.85, tw * 0.1, crownH * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Film softness + grain
  ctx.filter = 'blur(1.5px)';
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = 'none';
  try {
    const img = ctx.getImageData(0, 0, W, H);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.max(0, Math.min(255, d[i] + (rand() - 0.5) * 22));
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    ctx.putImageData(img, 0, 0);
  } catch {
    /* pixel access unavailable */
  }

  // Watermark
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SYNTHETIC SAMPLE — NOT A PATIENT', 24, 20);
  ctx.textAlign = 'right';
  ctx.fillText('SYNTHETIC SAMPLE — NOT A PATIENT', W - 24, H - 42);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.font = '700 72px system-ui, sans-serif';
  ctx.fillText('SYNTHETIC SAMPLE', W / 2, H * 0.83);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('R', 24, H / 2 - 13);
  ctx.textAlign = 'right';
  ctx.fillText('L', W - 24, H / 2 - 13);
  ctx.restore();
}

/** Generates the sample as a PNG File (in memory only). */
export async function generateSyntheticPanoramic(params?: JawEstimateParams): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE_WIDTH;
  canvas.height = SAMPLE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available');
  drawSyntheticPanoramic(ctx, params);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  );
  return new File([blob], SAMPLE_FILE_NAME, { type: 'image/png' });
}
