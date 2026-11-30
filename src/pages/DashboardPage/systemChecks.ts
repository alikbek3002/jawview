/** Real, local environment checks for the System Status panel. */
import { desktop } from '@/services/desktop';

/** Returns 'WebGL 2' / 'WebGL 1' or null if no context could be created. */
export function detectWebGL(): string | null {
  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2');
    if (gl2) {
      gl2.getExtension('WEBGL_lose_context')?.loseContext();
      return 'WebGL 2';
    }
    const gl1 = canvas.getContext('webgl');
    if (gl1) {
      gl1.getExtension('WEBGL_lose_context')?.loseContext();
      return 'WebGL 1';
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function detectBrowser(): string {
  if (desktop) return `JawView Desktop · Electron ${desktop.versions.electron.split('.')[0]}`;
  const ua = navigator.userAgent;
  const m =
    ua.match(/(Edg)\/(\d+)/) ??
    ua.match(/(OPR)\/(\d+)/) ??
    ua.match(/(Firefox)\/(\d+)/) ??
    ua.match(/(Chrome)\/(\d+)/) ??
    ua.match(/Version\/(\d+).*(Safari)/);
  if (!m) return 'Unknown';
  if (m[2] === 'Safari') return `Safari ${m[1]}`;
  const name = m[1] === 'Edg' ? 'Edge' : m[1] === 'OPR' ? 'Opera' : m[1];
  return `${name} ${m[2]}`;
}
