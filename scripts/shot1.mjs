// One screenshot: node scripts/shot1.mjs <url> <out.png> [waitMs=4000] [width=1440] [height=900] [fullPage=0]
import { chromium } from '@playwright/test';

const [url, out, wait = '4000', w = '1440', h = '900', full = '0'] = process.argv.slice(2);
const browser = await chromium.launch({ args: process.env.JV_GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, locale: 'ru-RU', reducedMotion: process.env.JV_RM ? 'reduce' : 'no-preference' });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 300)));
await page.goto(url);
await page.waitForTimeout(Number(wait));
await page.screenshot({ path: out, fullPage: full === '1' });
await browser.close();
console.log(errors.length ? errors.join('\n') : 'ok');
