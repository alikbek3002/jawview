// Renders the landing images from the running dev server (synthetic data only):
//   public/landing/estimate-3d.webp — estimated 3D of the synthetic sample, transparent background
//   public/landing/workspace.webp, public/landing/patient.webp — product shots
// Usage: node scripts/landing-renders.mjs [baseURL=http://localhost:5317] [only=all|estimate|shots]
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:5317';
const only = process.argv[3] ?? 'all';
mkdirSync('public/landing', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function toWebp(page, png, quality = 0.9) {
  const b64 = png.toString('base64');
  const data = await page.evaluate(
    async ({ b64, quality }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL('image/webp', quality);
    },
    { b64, quality },
  );
  return Buffer.from(data.split(',')[1], 'base64');
}

if (only === 'all' || only === 'estimate') {
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1.5, locale: 'en-US' });
  await page.goto(`${base}/xray?quality=medium`);
  await page.getByTestId('xray-use-sample').click();
  await page.waitForTimeout(1000);
  await page.getByTestId('xray-step-annotate').click();
  await page.waitForTimeout(12000);
  await page.evaluate(() => window.__jawview?.viewerStore.getState().requestCameraPreset('iso'));
  await page.waitForTimeout(6000);
  await page.addStyleTag({
    content:
      'html,body,#root,*{background:transparent !important;box-shadow:none !important} .jv-stage::after{display:none !important} [data-testid=estimated-label]{display:none !important}',
  });
  await page.waitForTimeout(800);
  const canvas = page.locator('[data-testid=xray-3d-preview] canvas').first();
  const png = await canvas.screenshot({ omitBackground: true });
  writeFileSync('public/landing/estimate-3d.webp', await toWebp(page, png, 0.92));
  await page.close();
  console.log('estimate-3d.webp');
}

if (only === 'all' || only === 'shots') {
  for (const [name, path, act] of [
    ['workspace', '/workspace?quality=high', null],
    ['patient', '/patient?quality=high', null],
  ]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: 'en-US' });
    await page.goto(base + path);
    await page.waitForTimeout(16000);
    if (act) await act(page);
    const png = await page.screenshot();
    writeFileSync(`public/landing/${name}.webp`, await toWebp(page, png, 0.86));
    await page.close();
    console.log(`${name}.webp`);
  }
}
await browser.close();
