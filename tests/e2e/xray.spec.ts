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
  // annotation and live 3D on one screen, with the honesty label on the model
  await expect(page.getByTestId('xray-3d-preview')).toBeVisible();
  await expect(page.getByTestId('estimated-label')).toBeVisible();
  await expect(page.getByTestId('xray-tooth-47')).toHaveAttribute('data-status', 'present');
  // default brush is "missing"
  await page.getByTestId('xray-tooth-47').click();
  await expect(page.getByTestId('xray-tooth-47')).toHaveAttribute('data-status', 'missing');
  await expect(page.getByTestId('xray-change-toast')).toContainText('47');

  await expect
    .poll(async () => {
      const s = await snap(page);
      return s && s.sourceType === 'xray-estimate' && !s.ids.includes('tooth-47') && s.ids.includes('tooth-46');
    })
    .toBe(true);

  // keys pick brushes: 3 = implant; Ctrl+Z undoes
  await page.keyboard.press('3');
  await expect(page.getByTestId('xray-status-implant')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('xray-tooth-46').click();
  await expect(page.getByTestId('xray-tooth-46')).toHaveAttribute('data-status', 'implant');
  await page.getByTestId('xray-tooth-16').click();
  await expect(page.getByTestId('xray-tooth-16')).toHaveAttribute('data-status', 'implant');
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('xray-tooth-16')).toHaveAttribute('data-status', 'present');

  // neural annotation: a usable button, or an "in research" chip that explains why — never a fake result
  const detect = page.getByTestId('xray-neural-detect');
  if ((await detect.count()) === 0) {
    await page.getByTestId('xray-neural-chip').click();
    await expect(page.getByTestId('xray-neural-reason')).toBeVisible();
  }

  await expect(page.getByTestId('xray-arch-width')).toBeVisible();
  await page.getByTestId('xray-step-result').click();
  await expect(page.getByTestId('xray-fold-view')).toBeVisible();
  await expect(page.getByTestId('xray-fold-tooth-46')).toHaveAttribute('data-status', 'implant');
  await expect(page.getByTestId('xray-fold-tooth-47')).toHaveAttribute('data-status', 'missing');
  await page.getByTestId('xray-result-blend').click();
  await expect(page.getByTestId('xray-blend-slider')).toBeVisible();
  await page.getByTestId('xray-open-workspace').click();
  await expect(page).toHaveURL(/\/workspace/);
  await expect(page.getByTestId('case-badge')).toHaveAttribute('data-source', 'xray-estimate');
  await expect(page.getByTestId('xray-pane')).toBeVisible();
  await expect(page.getByTestId('chart-tooth-46')).toHaveAttribute('data-status', 'implant');
  await expect(page.getByTestId('chart-note')).toContainText(/X-ray annotation/);
  const s = await snap(page);
  expect(s?.sourceType).toBe('xray-estimate');
  expect(s?.ids).not.toContain('tooth-47');

  // changes from the X-ray: highlighted and shown one by one (implant first)
  await page.getByTestId('tool-changes').click();
  await expect(page.getByTestId('changes-bar')).toBeVisible();
  await expect(page.getByTestId('changes-current')).toContainText('46');
  await page.getByTestId('changes-next').click();
  await expect(page.getByTestId('changes-current')).toContainText('47');
  // the sidebar groups the marked teeth by status
  await expect(page.getByTestId('marked-implant')).toContainText('46');
  // the estimate can be renamed (in memory)
  await page.getByTestId('case-rename').click();
  await page.getByTestId('case-title-input').fill('Patient A · OPG');
  await page.getByTestId('case-title-input').press('Enter');
  await expect(page.getByTestId('case-title')).toHaveText('Patient A · OPG');

  // the estimate is listed in Cases while the tab lives
  await page.getByRole('link', { name: 'Cases' }).first().click();
  await expect(page.getByTestId('case-row-estimate')).toBeVisible();
  await expect(page.getByTestId('case-row-estimate')).toContainText('Patient A · OPG');
});

test('patient mode shows the "estimated 3D" label and the story for an estimate', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/xray');
  await page.getByTestId('xray-use-sample').click();
  await page.getByTestId('xray-step-annotate').click();
  await page.getByTestId('xray-fill-sample').click();
  await expect(page.getByTestId('xray-tooth-46')).toHaveAttribute('data-status', 'implant');
  await page.getByTestId('xray-step-result').click();
  await page.getByTestId('xray-patient-view').click();
  await expect(page).toHaveURL(/\/patient/);
  await expect(page.getByTestId('estimated-label')).toBeVisible();
  await expect(page.getByTestId('patient-story')).toHaveAttribute('data-scene', 'snapshot');
  await page.getByTestId('patient-next').click();
  await expect(page.getByTestId('patient-story')).toHaveAttribute('data-scene', 'model');
  await page.getByTestId('patient-next').click();
  await expect(page.getByTestId('patient-story')).toHaveAttribute('data-scene', 'implant');
  await expect(page.getByTestId('patient-story')).toContainText('46');
  await expect(page.getByTestId('estimated-label')).toBeVisible();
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
