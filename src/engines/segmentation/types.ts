import type { JawCase, SegmentationJob } from '@/types/anatomy';

/**
 * Segmentation provider contract. The UI (AI Studio) only talks to this
 * interface, so a validated medical model can replace the demo later
 * without UI changes. See docs/AI_INTEGRATION.md.
 */
export interface SegmentationCapabilities {
  id: string;
  /** true = no inference happens; the result is predefined */
  isSimulation: boolean;
  supportsCancel: boolean;
  /** Case source types the provider accepts */
  acceptedSources: JawCase['sourceType'][];
  /** Features the provider can produce */
  features: Array<'segmentation' | 'tooth-identification' | 'bone-separation'>;
}

export interface SegmentationInput {
  caseId: string;
  /** Object ids of the predefined synthetic anatomy (demo) */
  objectIds: string[];
}

export type SegmentationUpdateListener = (job: SegmentationJob) => void;

export interface SegmentationProvider {
  getCapabilities(): SegmentationCapabilities;
  /** Validate and convert a case into provider input. Throws if unsupported. */
  prepareInput(c: JawCase): SegmentationInput;
  /** Starts the job; resolves with the final job state (completed / cancelled / error). */
  runSegmentation(input: SegmentationInput, onUpdate?: SegmentationUpdateListener): Promise<SegmentationJob>;
  getProgress(): SegmentationJob;
  cancel(): void;
  getResult(): SegmentationJob['result'];
}

export class NotImplementedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotImplemented';
  }
}

export class UnsupportedInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsupportedInput';
  }
}
