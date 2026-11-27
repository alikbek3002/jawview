let cached: boolean | null = null;

/** True if the browser can create a WebGL (2 or 1) context. Cached. */
export function detectWebGL(): boolean {
  if (cached !== null) return cached;
  try {
    const c = document.createElement('canvas');
    const ctx = c.getContext('webgl2') ?? c.getContext('webgl') ?? c.getContext('experimental-webgl');
    cached = !!ctx;
    const lose = (ctx as WebGLRenderingContext | null)?.getExtension?.('WEBGL_lose_context');
    lose?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}
