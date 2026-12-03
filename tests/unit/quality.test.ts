import { describe, expect, it } from 'vitest';
import { classifyGpu, dprFor, useQuality } from '@/stores/qualityStore';

describe('graphics quality tiers', () => {
  it('software rendering and tiny machines get the economical tier', () => {
    expect(classifyGpu('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)')).toBe('low');
    expect(classifyGpu('llvmpipe (LLVM 17.0.6, 256 bits)')).toBe('low');
    expect(classifyGpu('Microsoft Basic Render Driver')).toBe('low');
    expect(classifyGpu('ANGLE (Intel, Intel(R) UHD Graphics 620)', 2, 4)).toBe('low');
  });

  it('integrated GPUs are balanced, discrete and Apple GPUs get the full look', () => {
    expect(classifyGpu('ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0)')).toBe('medium');
    expect(classifyGpu('ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11)')).toBe('medium');
    expect(classifyGpu('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU Direct3D11)')).toBe('high');
    expect(classifyGpu('Apple M2')).toBe('high');
  });

  it('a masked renderer is decided by the machine', () => {
    expect(classifyGpu('', 8, 8)).toBe('high');
    expect(classifyGpu('', 4, 8)).toBe('medium');
  });

  it('pixel ratio is capped by tier', () => {
    expect(dprFor('low')).toEqual([1, 1]);
    expect(dprFor('medium')[1]).toBeLessThanOrEqual(1.5);
    expect(dprFor('high')[1]).toBe(2);
  });

  it('the choice is a UI preference: remembered, and "auto" forgets it', () => {
    useQuality.getState().setChoice('low');
    expect(useQuality.getState().tier).toBe('low');
    expect(localStorage.getItem('jawview.quality')).toBe('low');
    expect(document.documentElement.classList.contains('jv-lite')).toBe(true);
    useQuality.getState().setChoice('high');
    expect(useQuality.getState().tier).toBe('high');
    expect(document.documentElement.classList.contains('jv-lite')).toBe(false);
    useQuality.getState().setChoice('auto');
    expect(localStorage.getItem('jawview.quality')).toBeNull();
  });

  it('only "auto" steps down by itself when frames are slow', () => {
    useQuality.getState().setChoice('high');
    useQuality.getState().degrade();
    expect(useQuality.getState().tier).toBe('high');
    useQuality.setState({ choice: 'auto', tier: 'high' });
    useQuality.getState().degrade();
    expect(useQuality.getState().tier).toBe('medium');
    expect(useQuality.getState().degraded).toBe(true);
  });
});
