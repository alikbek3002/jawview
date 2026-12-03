// Frame rate of the 3D pages on this machine's real GPU (ANGLE / D3D11), per quality tier.
// Usage: node scripts/fps.mjs [baseURL=http://localhost:5317]
// Reads the scene's own measured fps (viewerStore.fps in dev builds) or counts rAF otherwise.
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:5317';
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pages = ['/', '/workspace', '/patient'];
const tiers = ['auto', 'high', 'medium', 'low'];
const rows = [];
let gpu = '';
for (const path of pages) {
  for (const tier of tiers) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const q = tier === 'auto' ? '' : `?quality=${tier}`;
    await page.goto(base + path + q);
    await page.waitForTimeout(7000);
    const r = await page.evaluate(
      () =>
        new Promise((res) => {
          let n = 0;
          const t0 = performance.now();
          const tick = () => {
            n++;
            if (performance.now() - t0 < 2000) requestAnimationFrame(tick);
            else {
              const c = document.createElement('canvas').getContext('webgl2');
              const ext = c?.getExtension('WEBGL_debug_renderer_info');
              res({
                raf: Math.round(n / 2),
                tier: document.querySelector('[data-quality]')?.getAttribute('data-quality') ?? '?',
                gpu: ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '',
              });
            }
          };
          requestAnimationFrame(tick);
        }),
    );
    gpu = r.gpu;
    rows.push(`${path.padEnd(11)} ${tier.padEnd(7)} → tier ${r.tier.padEnd(7)} ${r.raf} fps`);
    await page.close();
  }
}
await browser.close();
console.log(`GPU: ${gpu}\n${rows.join('\n')}`);
