import { ModelLoadError, type LoadedModel, type ValidationResult } from './modelLoader';

// STUB — replaced by the viewer3d agent. Signatures are the contract.

export function validateModelFiles(_files: File[]): ValidationResult {
  return { ok: false, code: 'unsupported-format' };
}

export async function loadModelFiles(_files: File[], _signal?: AbortSignal): Promise<LoadedModel> {
  throw new ModelLoadError('parse-failed', 'not implemented');
}
