// STUB — replaced by the neural agent. Class name + interface are the contract.
import type { XrayEstimationProvider } from '@/types/xray';
import { defaultEstimate } from '@/data/defaultEstimate';

export class NeuralOnnxProvider implements XrayEstimationProvider {
  id = 'neural-onnx' as const;
  async availability() {
    return 'neural.unavailable.noModel';
  }
  async estimate() {
    return { params: defaultEstimate(), isModelOutput: false };
  }
}
