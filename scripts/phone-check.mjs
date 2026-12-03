// Phone 390 px: no horizontal overflow on any page, in every language.
// Usage: node scripts/phone-check.mjs [baseURL]
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:5317';
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let bad = 0;
for (const locale of ['ru-RU', 'ky-KG', 'en-US']) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale });
  for (const path of ['/', '/dashboard', '/cases', '/xray', '/patient', '/settings', '/workspace']) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(base + path);
    await page.waitForTimeout(3500);
    const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth, lang: document.documentElement.lang }));
    const over = r.sw > r.w + 1;
    if (over || errors.length) bad++;
    console.log(`${locale} ${path.padEnd(11)} width ${r.sw}/${r.w}${over ? ' OVERFLOW' : ''}${errors.length ? ' ERR ' + errors.join(' | ').slice(0, 200) : ''}`);
    await page.close();
  }
  await ctx.close();
}
await browser.close();
console.log(bad ? `${bad} problem(s)` : 'phone: all clean');
