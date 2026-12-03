import { chromium, type FullConfig } from '@playwright/test';

/**
 * Warm the Vite dev server before the tests: on a cold start it compiles every route and
 * optimises dependencies on first request (sometimes with a full page reload), which on a
 * slow machine eats the first test's timeouts. Nothing is asserted here.
 */
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL ?? 'http://localhost:5180';
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  for (const path of ['/', '/dashboard', '/workspace', '/xray', '/patient', '/cases', '/settings']) {
    try {
      await page.goto(baseURL + path, { waitUntil: 'load', timeout: 90_000 });
      await page.waitForFunction(() => !document.querySelector('[role=status][aria-busy=true], [data-page-loader]'), null, { timeout: 30_000 }).catch(() => undefined);
      await page.waitForTimeout(1500);
    } catch {
      /* warming only */
    }
  }
  await browser.close();
}
