// Скриншоты продукта для колоды: веб-версия (или JAWVIEW_URL), русский язык, синтетический снимок.
// Запуск: PW_ROOT=<папка с node_modules/playwright> node docs/pitch/src/shots.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, 'shots');
mkdirSync(out, { recursive: true });
const require = createRequire(path.join(process.env.PW_ROOT || process.cwd(), 'package.json'));
const { chromium } = require('playwright');
const base = process.env.JAWVIEW_URL || 'https://jawview.vercel.app';

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5, locale: 'ru-RU' });
const page = await ctx.newPage();
const shot = async (name, wait = 3500) => {
  await page.waitForTimeout(wait);
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  console.log(name);
};
const id = (t) => page.getByTestId(t);

await page.goto(base + '/', { waitUntil: 'networkidle' });
await shot('landing', 6000);
await page.goto(base + '/xray', { waitUntil: 'networkidle' });
await id('xray-use-sample').click();
await shot('xray-lines');
await id('xray-step-annotate').click();
await id('xray-fill-sample').click();
await shot('xray-annotate', 6000);
await id('xray-step-result').click();
await shot('xray-fold', 5000);
await id('xray-open-workspace').click();
await page.waitForURL(/workspace/);
await shot('workspace', 7000);
await id('tool-changes').click();
await shot('changes', 5000);
await page.goto(base + '/xray', { waitUntil: 'domcontentloaded' }).catch(() => {});
await page.waitForTimeout(2000);
if (await id('xray-use-sample').count()) {
  await id('xray-use-sample').click();
  await id('xray-step-annotate').click();
  await id('xray-fill-sample').click();
}
await id('xray-step-result').click();
await id('xray-patient-view').click();
await page.waitForURL(/patient/);
await shot('patient-1', 5000);
await id('patient-next').click();
await shot('patient-2', 5000);
await id('patient-next').click();
await shot('patient-3', 5000);
// тот же кадр без карточки и плашки — только для выреза модели (на слайдах подпись о примерной 3D есть текстом)
await page.evaluate(() => {
  let el = document.querySelector('[data-testid="patient-next"]');
  while (el.parentElement && el.parentElement.getBoundingClientRect().width < 700) el = el.parentElement;
  el.style.visibility = 'hidden';
  const label = document.querySelector('[data-testid="estimated-label"]');
  if (label) label.style.visibility = 'hidden';
});
await shot('patient-clean', 500);
await browser.close();
