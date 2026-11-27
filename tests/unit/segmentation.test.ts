import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DemoSegmentationProvider, DEMO_STEPS, MedicalSegmentationProvider } from '@/engines/segmentation';
import type { JawCase } from '@/types/anatomy';
import { buildDemoAnatomy } from '@/data/demoAnatomy';

const demoCase = (): JawCase => ({
  id: 'JV-DEMO-001',
  title: 'cases.full.title',
  titleIsKey: true,
  sourceType: 'synthetic-demo',
  createdAt: new Date().toISOString(),
  anatomyObjects: buildDemoAnatomy(),
  notes: [],
  processingStatus: 'ready',
  isDemo: true,
});

describe('DemoSegmentationProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is a simulation', () => {
    const p = new DemoSegmentationProvider();
    expect(p.getCapabilities().isSimulation).toBe(true);
    expect(p.getProgress().isSimulation).toBe(true);
  });

  it('progresses through all steps to completed', async () => {
    const p = new DemoSegmentationProvider({ stepMs: 100 });
    const c = demoCase();
    const steps: (string | null)[] = [];
    const done = p.runSegmentation(p.prepareInput(c), (j) => steps.push(j.stepKey));
    expect(p.getProgress().status).toBe('preparing');
    await vi.advanceTimersByTimeAsync(100 * DEMO_STEPS.length);
    const job = await done;
    expect(job.status).toBe('completed');
    expect(job.progress).toBe(1);
    expect(job.isSimulation).toBe(true);
    expect(new Set(steps)).toEqual(new Set(DEMO_STEPS));
    expect(p.getResult()?.revealedObjectIds).toHaveLength(c.anatomyObjects.length);
  });

  it('can be cancelled', async () => {
    const p = new DemoSegmentationProvider({ stepMs: 100 });
    const done = p.runSegmentation(p.prepareInput(demoCase()));
    await vi.advanceTimersByTimeAsync(150);
    p.cancel();
    const job = await done;
    expect(job.status).toBe('cancelled');
    expect(p.getResult()).toBeNull();
    await vi.advanceTimersByTimeAsync(1000);
    expect(p.getProgress().status).toBe('cancelled');
  });

  it('rejects imported (non-demo) cases', () => {
    const p = new DemoSegmentationProvider();
    expect(() => p.prepareInput({ ...demoCase(), isDemo: false, sourceType: 'imported-3d-model' })).toThrow();
  });
});

describe('MedicalSegmentationProvider', () => {
  it('throws NotImplemented for every method', () => {
    const p = new MedicalSegmentationProvider();
    expect(() => p.getCapabilities()).toThrow(/validated model/);
    expect(() => p.prepareInput(demoCase())).toThrow(/validated model/);
    expect(() => p.runSegmentation({ caseId: 'x', objectIds: [] })).toThrow(/validated model/);
    expect(() => p.getProgress()).toThrow();
    expect(() => p.cancel()).toThrow();
    expect(() => p.getResult()).toThrow();
  });
});
