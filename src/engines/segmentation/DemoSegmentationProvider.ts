import type { JawCase, SegmentationJob } from '@/types/anatomy';
import {
  UnsupportedInputError,
  type SegmentationCapabilities,
  type SegmentationInput,
  type SegmentationProvider,
  type SegmentationUpdateListener,
} from './types';

/**
 * Demonstration provider. NO neural network inference is performed:
 * it walks through fixed steps on timers and "reveals" the objects that
 * already exist in the synthetic demo anatomy. isSimulation is always true.
 */
export const DEMO_STEPS = ['ai.steps.loading', 'ai.steps.preparing', 'ai.steps.revealing', 'ai.steps.completed'] as const;

const idle = (): SegmentationJob => ({
  id: '',
  provider: 'demo',
  status: 'idle',
  progress: 0,
  stepKey: null,
  isSimulation: true,
  result: null,
  error: null,
});

export class DemoSegmentationProvider implements SegmentationProvider {
  private job: SegmentationJob = idle();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private finish: ((j: SegmentationJob) => void) | null = null;
  private listener: SegmentationUpdateListener | undefined;
  private readonly stepMs: number;

  constructor(opts: { stepMs?: number } = {}) {
    this.stepMs = opts.stepMs ?? 1100;
  }

  getCapabilities(): SegmentationCapabilities {
    return {
      id: 'demo',
      isSimulation: true,
      supportsCancel: true,
      acceptedSources: ['synthetic-demo'],
      features: ['segmentation', 'tooth-identification', 'bone-separation'],
    };
  }

  prepareInput(c: JawCase): SegmentationInput {
    if (!c.isDemo || c.sourceType !== 'synthetic-demo') {
      throw new UnsupportedInputError('Demo segmentation is only available for synthetic demonstration cases.');
    }
    return { caseId: c.id, objectIds: c.anatomyObjects.map((o) => o.id) };
  }

  runSegmentation(input: SegmentationInput, onUpdate?: SegmentationUpdateListener): Promise<SegmentationJob> {
    this.clearTimer();
    this.listener = onUpdate;
    this.job = { ...idle(), id: 'demo-' + Date.now().toString(36), status: 'preparing', stepKey: DEMO_STEPS[0], progress: 0.05 };
    this.emit();
    return new Promise((resolve) => {
      this.finish = resolve;
      let step = 0;
      const tick = () => {
        step += 1;
        if (step < DEMO_STEPS.length - 1) {
          this.job = { ...this.job, status: 'running', stepKey: DEMO_STEPS[step], progress: step / (DEMO_STEPS.length - 1) };
          this.emit();
          this.timer = setTimeout(tick, this.stepMs);
        } else {
          this.job = {
            ...this.job,
            status: 'completed',
            stepKey: DEMO_STEPS[DEMO_STEPS.length - 1],
            progress: 1,
            result: { revealedObjectIds: [...input.objectIds] },
          };
          this.settle();
        }
      };
      this.timer = setTimeout(tick, this.stepMs);
    });
  }

  getProgress(): SegmentationJob {
    return this.job;
  }

  cancel(): void {
    if (this.job.status !== 'preparing' && this.job.status !== 'running') return;
    this.clearTimer();
    this.job = { ...this.job, status: 'cancelled', result: null };
    this.settle();
  }

  getResult(): SegmentationJob['result'] {
    return this.job.status === 'completed' ? this.job.result : null;
  }

  private emit() {
    this.listener?.(this.job);
  }

  private settle() {
    this.timer = null;
    this.emit();
    this.finish?.(this.job);
    this.finish = null;
  }

  private clearTimer() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}
