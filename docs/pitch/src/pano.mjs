// Чистый синтетический панорамный снимок (без линий интерфейса) → shots/pano.png
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(process.env.PW_ROOT || process.cwd(), 'package.json'));
const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5, locale: 'ru-RU' });
await page.goto((process.env.JAWVIEW_URL || 'https://jawview.vercel.app') + '/xray', { waitUntil: 'networkidle' });
await page.getByTestId('xray-use-sample').click();
await page.waitForTimeout(2500);
const data = await page.evaluate(async () => {
  const els = [...document.querySelectorAll('img, canvas, svg image')];
  const el = els.find((e) => e.getBoundingClientRect().width > 600);
  if (!el) return null;
  if (el.tagName === 'CANVAS') return el.toDataURL('image/png');
  const src = el.getAttribute('src') || el.getAttribute('href');
  const img = new Image();
  img.src = src;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  c.getContext('2d').drawImage(img, 0, 0);
  return c.toDataURL('image/png');
});
if (!data) throw new Error('снимок не найден');
const { writeFileSync } = await import('node:fs');
writeFileSync(path.join(here, 'shots', 'pano.png'), Buffer.from(data.split(',')[1], 'base64'));
console.log('pano');
await browser.close();
