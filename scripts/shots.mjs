// Screenshots of every screen for design review.
// Usage: node scripts/shots.mjs <baseURL> <outDir> [lang=ru]
// Desktop 1440×900 and phone 390×844. Logs console errors and non-local requests.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const base = process.argv[2] ?? 'http://localhost:5317';
const out = process.argv[3] ?? 'shots';
const lang = process.argv[4] ?? 'ru';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  args: process.env.JV_GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const problems = [];

async function shoot(ctx, name, path, act, wait = 2500) {
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`${name}: console: ${m.text().slice(0, 200)}`);
  });
  page.on('pageerror', (e) => problems.push(`${name}: pageerror: ${e.message.slice(0, 200)}`));
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (!['localhost', '127.0.0.1', new URL(base).hostname].includes(u.hostname) && !u.protocol.startsWith('data') && !u.protocol.startsWith('blob'))
      problems.push(`${name}: external request ${r.url()}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`${name}: HTTP ${r.status()} ${r.url()}`);
  });
  await page.goto(base + path, { waitUntil: 'load' });
  await page.waitForTimeout(wait);
  if (act) await act(page);
  await page.screenshot({ path: join(out, `${name}.png`) });
  if (name.endsWith('-desktop') && path === '/') await page.screenshot({ path: join(out, `${name}-full.png`), fullPage: true });
  await page.close();
}

for (const [suffix, viewport, mobile] of [
  ['desktop', { width: 1440, height: 900 }, false],
  ['phone', { width: 390, height: 844 }, true],
]) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, locale: lang === 'kg' ? 'ky-KG' : lang === 'en' ? 'en-US' : 'ru-RU' });
  await shoot(ctx, `01-landing-${suffix}`, '/', null, 4000);
  await shoot(ctx, `02-dashboard-${suffix}`, '/dashboard');
  await shoot(ctx, `03-cases-${suffix}`, '/cases');
  await shoot(ctx, `04-workspace-${suffix}`, '/workspace', null, 4000);
  await shoot(ctx, `05-xray-${suffix}`, '/xray');
  await shoot(ctx, `06-xray-annotate-${suffix}`, '/xray', async (p) => {
    await p.getByTestId('xray-use-sample').click();
    await p.waitForTimeout(800);
    await p.getByTestId('xray-step-annotate').click({ timeout: 5000 }).catch(() => problems.push('annotate step not clickable'));
    await p.waitForTimeout(3500);
  });
  await shoot(ctx, `07-patient-${suffix}`, '/patient', null, 4000);
  if (!mobile)
    await shoot(ctx, `08-present-${suffix}`, '/workspace', async (p) => {
      await p.getByTestId('tool-present').click();
      await p.waitForTimeout(2500);
    });
  await shoot(ctx, `09-settings-${suffix}`, '/settings');
  await ctx.close();
}
await browser.close();
console.log(problems.length ? problems.join('\n') : 'no problems');
