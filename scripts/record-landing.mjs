// Screen recording of the landing (real GPU through ANGLE/D3D11 when available).
// Usage: node scripts/record-landing.mjs <baseURL> <outDir>
// Produces <outDir>/<random>.webm; convert with ffmpeg afterwards.
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:5317';
const outDir = process.argv[3] ?? 'recordings';
const size = { width: 1280, height: 800 };
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: size, locale: 'ru-RU', recordVideo: { dir: outDir, size } });
const page = await ctx.newPage();
// warm the chunks first so the recording starts with the real intro, not a loader
await page.goto(base + '/');
await page.waitForTimeout(3000);
await page.goto(base + '/');
await page.mouse.move(640, 400);
await page.waitForTimeout(3800);
// the model leans towards the pointer
for (let i = 0; i <= 40; i++) {
  await page.mouse.move(640 + Math.sin(i / 6) * 420, 400 + Math.cos(i / 9) * 180);
  await page.waitForTimeout(30);
}
await page.waitForTimeout(600);
// smooth scroll through the X-ray → 3D story and on
async function glide(to, ms) {
  await page.evaluate(
    ([to, ms]) =>
      new Promise((res) => {
        const from = window.scrollY;
        const t0 = performance.now();
        const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
        const tick = (now) => {
          const t = Math.min(1, (now - t0) / ms);
          window.scrollTo(0, from + (to - from) * ease(t));
          if (t < 1) requestAnimationFrame(tick);
          else res(null);
        };
        requestAnimationFrame(tick);
      }),
    [to, ms],
  );
}
const story = await page.evaluate(() => {
  const el = document.querySelector('[data-testid=landing-story]');
  const r = el.getBoundingClientRect();
  return { top: r.top + window.scrollY, h: el.offsetHeight };
});
await glide(story.top, 1200);
await page.waitForTimeout(500);
await glide(story.top + (story.h - 800) * 0.3, 2600);
await page.waitForTimeout(500);
await glide(story.top + (story.h - 800) * 0.58, 2600);
await page.waitForTimeout(500);
await glide(story.top + (story.h - 800) * 0.8, 2600);
await page.waitForTimeout(500);
await glide(story.top + (story.h - 800) * 1.0, 2200);
await page.waitForTimeout(1200);
await glide(story.top + story.h + 200, 1600);
await page.waitForTimeout(1600);
await glide(story.top + story.h + 1100, 1800);
await page.waitForTimeout(2200);
await ctx.close();
await browser.close();
console.log('done');
