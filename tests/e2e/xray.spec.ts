import { expect, test } from '@playwright/test';

/** X-ray → estimated 3D flow. Store is read through `window.__jawview` (dev builds). */

type Snap = { sourceType: string; ids: string[] } | null;
const snap = (page: import('@playwright/test').Page) =>
  page.evaluate<Snap>(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const c = (window as any).__jawview.caseStore.getState().currentCase;
    return c ? { sourceType: c.sourceType, ids: c.anatomyObjects.map((o: { id: string }) => o.id) } : null;
  });

test('synthetic sample → annotate → estimated case → workspace', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/xray');
  await expect(page.getByTestId('xray-disclaimer')).toBeVisible();
  await expect(page.getByTestId('xray-step-load')).toBeVisible();
  await page.getByTestId('xray-use-sample').click();
  await expect(page.getByTestId('xray-guide-occlusalY')).toBeVisible();

  await page.getByTestId('xray-step-annotate').click();
  await expect(page.getByTestId('xray-tooth-36')).toHaveAttribute('data-status', 'present');
  await page.getByTestId('xray-tooth-36').click();
  await expect(page.getByTestId('xray-tooth-36')).toHaveAttribute('data-status', 'missing');

  await expect
    .poll(async () => {
      const s = await snap(page);
      return s && s.sourceType === 'xray-estimate' && !s.ids.includes('tooth-36') && s.ids.includes('tooth-35');
    })
    .toBe(true);

  // brush palette paints
  await page.getByTestId('xray-status-implant').click();
  await page.getByTestId('xray-tooth-46').click();
  await expect(page.getByTestId('xray-tooth-46')).toHaveAttribute('data-status', 'implant');

  // neural button exists; disabled with an explanation when no model is installed
  const neural = page.getByTestId('xray-neural-detect');
  await expect(neural).toBeVisible();
  if (await neural.isDisabled()) await expect(page.getByTestId('xray-neural-reason')).toBeVisible();

  await expect(page.getByTestId('xray-arch-width')).toBeVisible();
  await page.getByTestId('xray-step-result').click();
  await expect(page.getByTestId('xray-3d-preview')).toBeVisible();
  await page.getByTestId('xray-open-workspace').click();
  await expect(page).toHaveURL(/\/workspace/);
  await expect(page.getByTestId('case-badge')).toHaveAttribute('data-source', 'xray-estimate');
  await expect(page.getByTestId('chart-note')).toContainText(/X-ray annotation/);
  const s = await snap(page);
  expect(s?.sourceType).toBe('xray-estimate');
  expect(s?.ids).not.toContain('tooth-36');
});

test('Import Center offers "build estimated 3D" for a PNG', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/workspace?import=1');
  await expect(page.getByTestId('import-modal')).toBeVisible();
  // 1×1 PNG
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    'base64',
  );
  await page.getByTestId('import-input').setInputFiles({ name: 'opg.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByTestId('import-build-xray')).toBeVisible();
  await page.getByTestId('import-build-xray').click();
  await expect(page).toHaveURL(/\/xray/);
  await expect(page.getByTestId('xray-step-calibrate')).toHaveAttribute('aria-current', 'step');
});

test('DICOM is rejected with a clear message', async ({ page }) => {
  await page.goto('/xray');
  await page.getByTestId('xray-input').setInputFiles({ name: 'scan.dcm', mimeType: 'application/dicom', buffer: Buffer.from('DICM') });
  await expect(page.getByTestId('xray-error')).toContainText(/DICOM/);
});
