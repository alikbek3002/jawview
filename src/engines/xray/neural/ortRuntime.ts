/**
 * The only module that touches onnxruntime-web. It is imported dynamically by
 * NeuralOnnxProvider.estimate(), so ORT (JS + ~15 MB wasm) is never in the main bundle
 * and is fetched only when a trained model is actually present.
 *
 * The wasm binary is served by Vite from our own origin (the `?url` import emits it as
 * a hashed asset) — no CDN. We use the CPU wasm build; WebGPU is a later optimisation.
 */
import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';

export type { InferenceSession, Tensor } from 'onnxruntime-web/wasm';

let configured = false;

function configure() {
  if (configured) return;
  ort.env.wasm.wasmPaths = { wasm: wasmUrl };
  // Threads need SharedArrayBuffer (cross-origin isolation); fall back to 1 thread.
  ort.env.wasm.numThreads = globalThis.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  configured = true;
}

export async function createSession(modelBytes: ArrayBuffer): Promise<ort.InferenceSession> {
  configure();
  return ort.InferenceSession.create(new Uint8Array(modelBytes), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
}

export function makeInput(data: Float32Array, size: number): ort.Tensor {
  return new ort.Tensor('float32', data, [1, 3, size, size]);
}
