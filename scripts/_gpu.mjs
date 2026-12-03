import { chromium } from '@playwright/test';
const args = process.argv[2] === 'sw' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://localhost:5317' + (process.argv[3] ?? '/'));
page.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text().slice(0, 200)));
await page.waitForTimeout(6000);
console.log(await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const tick = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(tick); else res('raf/s ' + n); }; requestAnimationFrame(tick); })));
const r = await page.evaluate(() => {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2');
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const f = window.__jawview.viewerStore.getState().fps; return { f, gpu: gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), fps: window.__jawview.viewerStore.getState().fps, tier: document.querySelector('[data-quality]')?.getAttribute('data-quality') };
});
console.log(JSON.stringify(r));
await browser.close();
