import type { JawCase, SegmentationJob } from '@/types/anatomy';
import {
  NotImplementedError,
  type SegmentationCapabilities,
  type SegmentationInput,
  type SegmentationProvider,
} from './types';

const MSG = 'Requires a validated model; see docs/AI_INTEGRATION.md';

/**
 * PLACEHOLDER for a real medical segmentation provider (planned v0.4:
 * nnU-Net-class model exported to ONNX, run locally via onnxruntime-web).
 *
 * Intended flow once a validated model exists:
 *   prepareInput    — DICOM volume (v0.3 engine) → normalized tensor, spacing, orientation
 *   runSegmentation — local inference in a worker, chunked, cancellable
 *   getResult       — label volume → per-structure surfaces (marching cubes)
 *
 * Every method throws: this class must never return fabricated results.
 */
export class MedicalSegmentationProvider implements SegmentationProvider {
  getCapabilities(): SegmentationCapabilities {
    throw new NotImplementedError(MSG);
  }
  prepareInput(c: JawCase): SegmentationInput {
    void c;
    throw new NotImplementedError(MSG);
  }
  runSegmentation(input: SegmentationInput): Promise<SegmentationJob> {
    void input;
    throw new NotImplementedError(MSG);
  }
  getProgress(): SegmentationJob {
    throw new NotImplementedError(MSG);
  }
  cancel(): void {
    throw new NotImplementedError(MSG);
  }
  getResult(): SegmentationJob['result'] {
    throw new NotImplementedError(MSG);
  }
}
