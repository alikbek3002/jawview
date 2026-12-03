// Screenshots at several scroll positions:
// node scripts/shotscroll.mjs <url> <outPrefix> <w> <h> <y1,y2,...> [firstWait=6000]
import { chromium } from '@playwright/test';

const [url, prefix, w = '1440', h = '900', ys = '0', wait = '6000'] = process.argv.slice(2);
const browser = await chromium.launch({ args: process.env.JV_GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, locale: 'ru-RU' });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 300)));
await page.goto(url);
await page.waitForTimeout(Number(wait));
let i = 0;
for (const y of ys.split(',')) {
  await page.evaluate((yy) => window.scrollTo(0, yy), Number(y));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${prefix}-${i++}.png` });
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'ok');
