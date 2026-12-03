import { create } from 'zustand';

/**
 * Graphics quality. The look scales with the machine instead of one setting for all:
 *   high   — discrete / Apple GPU: ambient occlusion, contact shadows, glass blur, 2× pixels
 *   medium — integrated GPU (Intel UHD / Iris, Radeon Vega): contact shadows, glass, ≤1.5× pixels
 *   low    — software rendering (SwiftShader, llvmpipe) or a tiny machine: no post effects,
 *            1× pixels, no glass blur, no blur in transitions (`html.jv-lite`)
 * The choice "auto | high | low" is a UI preference (localStorage), never medical data.
 * `?quality=high|medium|low` overrides it for testing and screenshots.
 */
export type QualityTier = 'high' | 'medium' | 'low';
export type QualityChoice = 'auto' | 'high' | 'low';

const KEY = 'jawview.quality';

let gpuName: string | null = null;

/** Unmasked GPU name when the browser tells it (empty string otherwise). Cached. */
export function gpuRenderer(): string {
  if (gpuName !== null) return gpuName;
  gpuName = '';
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | null;
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      gpuName = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || '';
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    gpuName = '';
  }
  return gpuName;
}

/** Pure classification, exported for tests. */
export function classifyGpu(renderer: string, cores = 8, memoryGb = 8): QualityTier {
  const r = renderer.toLowerCase();
  if (/swiftshader|llvmpipe|softpipe|software|microsoft basic render/.test(r)) return 'low';
  if (cores <= 2 || memoryGb <= 2) return 'low';
  if (/nvidia|geforce|quadro|rtx|radeon (rx|pro)|\brx ?\d{3,4}|apple m\d|apple gpu/.test(r)) return 'high';
  if (/intel|iris|uhd|hd graphics|vega|radeon\(tm\) graphics|mali|adreno|powervr/.test(r)) return 'medium';
  // unknown (masked) renderer: decide by the machine
  return cores >= 8 && memoryGb >= 8 ? 'high' : 'medium';
}

export function detectTier(): QualityTier {
  if (typeof window === 'undefined') return 'medium';
  const nav = navigator as Navigator & { deviceMemory?: number };
  return classifyGpu(gpuRenderer(), nav.hardwareConcurrency || 4, nav.deviceMemory || 8);
}

function urlOverride(): QualityTier | null {
  if (typeof window === 'undefined') return null;
  const q = new URLSearchParams(window.location.search).get('quality');
  return q === 'high' || q === 'medium' || q === 'low' ? q : null;
}

function storedChoice(): QualityChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'high' || v === 'low' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

function resolve(choice: QualityChoice): QualityTier {
  const forced = urlOverride();
  if (forced) return forced;
  if (choice === 'high') return 'high';
  if (choice === 'low') return 'low';
  return detectTier();
}

interface QualityState {
  choice: QualityChoice;
  tier: QualityTier;
  /** the 3D scene measured a slow frame rate and stepped down by itself */
  degraded: boolean;
  setChoice: (c: QualityChoice) => void;
  degrade: () => void;
}

function applyHtmlClass(tier: QualityTier) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('jv-lite', tier === 'low');
}

export const useQuality = create<QualityState>((set, get) => {
  const choice = storedChoice();
  const tier = resolve(choice);
  applyHtmlClass(tier);
  return {
    choice,
    tier,
    degraded: false,
    setChoice: (c) => {
      try {
        if (c === 'auto') localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, c);
      } catch {
        /* private mode: keep it for this session only */
      }
      const t = resolve(c);
      applyHtmlClass(t);
      set({ choice: c, tier: t, degraded: false });
    },
    /** One step down (high → medium → low) when the scene cannot keep up; only in "auto". */
    degrade: () => {
      const s = get();
      if (s.choice !== 'auto' || urlOverride()) return;
      const next: QualityTier = s.tier === 'high' ? 'medium' : 'low';
      if (next === s.tier) return;
      applyHtmlClass(next);
      set({ tier: next, degraded: true });
    },
  };
});

/** Pixel ratio range for the WebGL canvas per tier. */
export function dprFor(tier: QualityTier): [number, number] {
  return tier === 'high' ? [1, 2] : tier === 'medium' ? [1, 1.5] : [1, 1];
}
