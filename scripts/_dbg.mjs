import { chromium } from '@playwright/test';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU' });
page.on('console', (m) => console.log('console', m.type(), m.text().slice(0, 200)));
await page.goto('http://localhost:5317/?quality=low');
await page.waitForTimeout(5000);
for (const y of [2400, 3000, 3300, 3600]) {
  await page.evaluate((yy) => window.scrollTo(0, yy), y);
  await page.waitForTimeout(1200);
  const info = await page.evaluate(() => ({ y: window.scrollY, h: document.documentElement.scrollHeight, p: getComputedStyle(document.querySelector('.lp-story')).getPropertyValue('--p'), heroTop: document.querySelector('[data-testid=landing-hero]')?.getBoundingClientRect().top }));
  console.log(y, JSON.stringify(info));
}
await page.screenshot({ path: 'C:/Users/User/.claude/jobs/a4ed756b/tmp/dbg.png' });
await browser.close();
