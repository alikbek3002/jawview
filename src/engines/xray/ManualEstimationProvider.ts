import type { XrayEstimationProvider } from '@/types/xray';
import { defaultEstimate } from '@/data/defaultEstimate';

/** The doctor annotates by hand: start from the population template. */
export class ManualEstimationProvider implements XrayEstimationProvider {
  id = 'manual' as const;
  async availability() {
    return null;
  }
  async estimate() {
    return { params: defaultEstimate(), isModelOutput: false };
  }
}
