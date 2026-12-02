import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_CALIBRATION, fdiAt, nextStatus, normalizeCalibration, toothCell } from '@/engines/xray/calibration';
import { validateXrayFile, xraySession } from '@/services/xraySession';
import { ManualEstimationProvider } from '@/engines/xray/ManualEstimationProvider';
import { useXrayEditor } from '@/features/xray-to-3d/xrayEditorStore';

describe('tooth status cycle', () => {
  it('cycles present → missing → implant → crown → present', () => {
    expect(nextStatus('present')).toBe('missing');
    expect(nextStatus('missing')).toBe('implant');
    expect(nextStatus('implant')).toBe('crown');
    expect(nextStatus('crown')).toBe('present');
  });

  it('default brush is "missing"; a second click restores "present"; origin is manual', () => {
    const ed = useXrayEditor.getState();
    ed.begin(1);
    expect(useXrayEditor.getState().brush).toBe('missing');
    ed.clickTooth(47);
    expect(useXrayEditor.getState().params.teeth[47]).toMatchObject({ status: 'missing', origin: 'manual' });
    expect(useXrayEditor.getState().lastChange).toMatchObject({ fdi: 47, status: 'missing' });
    useXrayEditor.getState().clickTooth(47);
    expect(useXrayEditor.getState().params.teeth[47].status).toBe('present');
    useXrayEditor.getState().setBrush('crown');
    useXrayEditor.getState().clickTooth(11);
    expect(useXrayEditor.getState().params.teeth[11].status).toBe('crown');
    useXrayEditor.getState().setGlobal('archWidth', 5);
    expect(useXrayEditor.getState().params.archWidth).toBe(1.15);
  });

  it('undo steps back through clicks; slider drags coalesce into one step', () => {
    const ed = useXrayEditor.getState();
    ed.begin(2);
    ed.clickTooth(25);
    useXrayEditor.getState().setBrush('implant');
    useXrayEditor.getState().clickTooth(46);
    expect(useXrayEditor.getState().past).toHaveLength(2);
    for (const v of [1.02, 1.05, 1.08]) useXrayEditor.getState().setGlobal('archWidth', v);
    expect(useXrayEditor.getState().past).toHaveLength(3);
    useXrayEditor.getState().undo();
    expect(useXrayEditor.getState().params.archWidth).toBe(1);
    useXrayEditor.getState().undo();
    expect(useXrayEditor.getState().params.teeth[46].status).toBe('present');
    useXrayEditor.getState().undo();
    expect(useXrayEditor.getState().params.teeth[25].status).toBe('present');
    useXrayEditor.getState().undo(); // empty stack: no-op
    expect(useXrayEditor.getState().past).toHaveLength(0);
  });

  it('applyStatuses fills the sample annotation as one undo step', async () => {
    const { sampleEstimate } = await import('@/engines/xray/syntheticPanoramic');
    const ed = useXrayEditor.getState();
    ed.begin(3);
    ed.applyStatuses(sampleEstimate());
    const t = useXrayEditor.getState().params.teeth;
    expect([t[47].status, t[25].status, t[46].status, t[16].status]).toEqual(['missing', 'missing', 'implant', 'crown']);
    useXrayEditor.getState().undo();
    expect(useXrayEditor.getState().params.teeth[46].status).toBe('present');
  });
});

describe('calibration → grid mapping', () => {
  const c = DEFAULT_CALIBRATION;
  it('upper row runs 18…28 from image left, lower 48…38', () => {
    expect(fdiAt(c, c.left + 0.001, c.occlusalY - 0.01)).toBe(18);
    expect(fdiAt(c, c.right - 0.001, c.occlusalY - 0.01)).toBe(28);
    expect(fdiAt(c, c.left + 0.001, c.occlusalY + 0.01)).toBe(48);
    expect(fdiAt(c, c.right - 0.001, c.occlusalY + 0.01)).toBe(38);
    expect(fdiAt(c, 0.5 - 0.001, c.occlusalY - 0.01)).toBe(11);
    expect(fdiAt(c, 0.5 + 0.001, c.occlusalY + 0.01)).toBe(31);
  });
  it('outside the guides maps to nothing', () => {
    expect(fdiAt(c, c.left - 0.01, c.occlusalY)).toBeNull();
    expect(fdiAt(c, 0.5, c.upperApexY - 0.01)).toBeNull();
  });
  it('cells tile the span between guides; molars wider than incisors', () => {
    const a = toothCell(c, 18)!;
    const b = toothCell(c, 28)!;
    expect(a.x).toBeCloseTo(c.left);
    expect(b.x + b.w).toBeCloseTo(c.right);
    expect(a.w).toBeGreaterThan(toothCell(c, 11)!.w);
    expect(toothCell(c, 99)).toBeNull();
  });
  it('normalize keeps guides ordered', () => {
    const n = normalizeCalibration({ left: 0.9, right: 0.1, occlusalY: 0.5, upperApexY: 0.7, lowerApexY: 0.2 });
    expect(n.right).toBeGreaterThan(n.left);
    expect(n.upperApexY).toBeLessThan(n.occlusalY);
    expect(n.lowerApexY).toBeGreaterThan(n.occlusalY);
  });
});

describe('xraySession', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('validates type, size and DICOM', () => {
    expect(validateXrayFile({ name: 'a.png', type: 'image/png', size: 10 })).toBeNull();
    expect(validateXrayFile({ name: 'a.JPG', size: 10 })).toBeNull();
    expect(validateXrayFile({ name: 'a.dcm', size: 10 })).toBe('dicom-not-supported');
    expect(validateXrayFile({ name: 'a.stl', size: 10 })).toBe('unsupported-type');
    expect(validateXrayFile({ name: 'a.png', size: 31 * 1024 * 1024 })).toBe('too-large');
  });

  it('clear() revokes the object URL and closes the bitmap', async () => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 100, height: 50, close })));
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:xray-1');
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const e = await xraySession.set(new File(['x'], 'opg.png', { type: 'image/png' }));
    expect(create).toHaveBeenCalled();
    expect(e.meta).toMatchObject({ fileName: 'opg.png', width: 100, height: 50, isSynthetic: false });
    expect(xraySession.get()).not.toBeNull();
    xraySession.clear();
    expect(revoke).toHaveBeenCalledWith('blob:xray-1');
    expect(close).toHaveBeenCalled();
    expect(xraySession.get()).toBeNull();
  });

  it('rejects DICOM with a clear code and keeps nothing', async () => {
    await expect(xraySession.set(new File(['x'], 'scan.dcm'))).rejects.toMatchObject({ code: 'dicom-not-supported' });
    expect(xraySession.get()).toBeNull();
  });
});

describe('ManualEstimationProvider', () => {
  it('is always available and returns the template', async () => {
    const p = new ManualEstimationProvider();
    expect(await p.availability()).toBeNull();
    const r = await p.estimate();
    expect(r.isModelOutput).toBe(false);
    expect(Object.keys(r.params.teeth)).toHaveLength(32);
  });
});
