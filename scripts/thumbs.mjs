// Preview images of the synthetic demo cases for Home / Cases cards.
// Usage: node scripts/thumbs.mjs [baseURL=http://localhost:5317]
// Renders /workspace?case=<id> (reduced motion: no intro), hides the overlays and saves the
// 3D stage as public/thumbs/<id>.jpg. Synthetic anatomy only — never real data.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:5317';
const ids = ['JV-DEMO-001', 'JV-DEMO-002', 'JV-DEMO-003'];
mkdirSync('public/thumbs', { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const id of ids) {
  // a fresh context per case: SwiftShader may stop drawing in a second WebGL page of one context
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce', locale: 'en-US' });
  const page = await ctx.newPage();
  await page.goto(`${base}/workspace?case=${id}&quality=medium`);
  await page.waitForSelector('[data-testid="jaw-canvas"] canvas');
  await page.waitForTimeout(9000);
  // crop away the caption strip at the bottom (the cards carry their own synthetic label)
  const box = await page.locator('[data-testid="jaw-canvas"]').first().boundingBox();
  const clip = { x: box.x + box.width * 0.12, y: box.y + box.height * 0.1, width: box.width * 0.76, height: box.height * 0.78 };
  await page.screenshot({ path: `public/thumbs/${id}.jpg`, type: 'jpeg', quality: 82, clip });
  await ctx.close();
  console.log('saved', id);
}
await browser.close();
