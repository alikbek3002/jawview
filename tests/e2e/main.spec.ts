import { expect, test, type Page } from '@playwright/test';

/**
 * Main flows of JawView v0.1. Store state is read through `window.__jawview`
 * (exposed in dev builds only). data-testid values are the contract with the UI.
 */

type Obj = { id: string; visibility: boolean; opacity: number };
type CaseSnapshot = {
  currentCase: { id: string; isDemo: boolean; anatomyObjects: Obj[] } | null;
  selectedObjectId: string | null;
};

async function caseState(page: Page): Promise<CaseSnapshot> {
  return page.evaluate(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const s = (window as any).__jawview.caseStore.getState();
    return { currentCase: s.currentCase, selectedObjectId: s.selectedObjectId };
  });
}

async function viewerNonce(page: Page): Promise<number> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return page.evaluate(() => (window as any).__jawview.viewerStore.getState().cameraRequest.nonce as number);
}

async function objectOf(page: Page, id: string): Promise<Obj | undefined> {
  const s = await caseState(page);
  return s.currentCase?.anatomyObjects.find((o) => o.id === id);
}

async function waitForStore(page: Page) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await page.waitForFunction(() => Boolean((window as any).__jawview?.caseStore?.getState().currentCase));
}

async function openWorkspace(page: Page) {
  await page.goto('/workspace');
  await waitForStore(page);
}

/** The import input lives in the Import Center modal; open it if it is not mounted yet. */
async function importInput(page: Page) {
  const input = page.getByTestId('import-input');
  if ((await input.count()) === 0) {
    // Import lives in the workspace "…" menu
    await page.getByTestId('more-menu').click();
    await page.getByTestId('topbar-import').click();
  }
  await expect(input).toBeAttached();
  return input;
}

/** Validation runs when the user presses Open in the Import Center. */
async function submitImport(page: Page) {
  if (await page.getByTestId('import-error').isVisible()) return;
  const open = page.getByTestId('import-open');
  if ((await open.count()) > 0 && (await open.isEnabled())) await open.click({ timeout: 5_000 }).catch(() => undefined);
}

const ASCII_STL = `solid tri
facet normal 0 0 1
  outer loop
    vertex 0 0 0
    vertex 10 0 0
    vertex 0 10 0
  endloop
endfacet
endsolid tri
`;

test.describe('landing', () => {
  test('renders hero with live 3D container and launches the workspace', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('jaw-canvas').first()).toBeVisible();
    await page.getByTestId('hero-launch').click();
    await expect(page).toHaveURL(/\/workspace/);
  });
});

test.describe('dashboard', () => {
  test('JV-DEMO-002 card opens the mandible demo with the upper jaw hidden', async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByTestId('dashboard-case-JV-DEMO-002').click();
    await expect(page).toHaveURL(/\/workspace/);
    await waitForStore(page);
    await expect.poll(async () => (await caseState(page)).currentCase?.id).toBe('JV-DEMO-002');
    expect((await objectOf(page, 'upper-jaw'))?.visibility).toBe(false);
  });
});

test.describe('workspace', () => {
  test('object tree selection shows in Properties', async ({ page }) => {
    await openWorkspace(page);
    // tooth groups start folded: four lines, not thirty-six
    await expect(page.getByTestId('tree-item-tooth-36')).toHaveCount(0);
    await page.getByTestId('tree-expand-lower-teeth').click();
    await page.getByTestId('tree-item-tooth-36').click();
    await expect.poll(async () => (await caseState(page)).selectedObjectId).toBe('tooth-36');
    await page.getByTestId('tab-properties').click();
    await expect(page.getByTestId('selected-name')).toContainText('36');
  });

  test('visibility toggle updates the store', async ({ page }) => {
    await openWorkspace(page);
    const before = (await objectOf(page, 'upper-jaw'))!.visibility;
    await page.getByTestId('visibility-upper-jaw').click();
    await expect.poll(async () => (await objectOf(page, 'upper-jaw'))?.visibility).toBe(!before);
  });

  test('opacity slider changes the selected object opacity', async ({ page }) => {
    await openWorkspace(page);
    await page.getByTestId('chart-tooth-36').click();
    await page.getByTestId('tab-properties').click();
    const slider = page.getByTestId('opacity-slider');
    const min = Number((await slider.getAttribute('min')) ?? 0);
    const max = Number((await slider.getAttribute('max')) ?? 1);
    await slider.fill(String(min + (max - min) / 2));
    await expect.poll(async () => (await objectOf(page, 'tooth-36'))?.opacity).toBeLessThan(0.9);
  });

  test('dental chart selects a tooth', async ({ page }) => {
    await openWorkspace(page);
    const anatomyTab = page.getByTestId('tab-anatomy');
    if ((await anatomyTab.count()) > 0) await anatomyTab.click();
    await page.getByTestId('chart-tooth-11').click();
    await expect.poll(async () => (await caseState(page)).selectedObjectId).toBe('tooth-11');
  });

  test('Front camera tool issues a camera request', async ({ page }) => {
    await openWorkspace(page);
    const n0 = await viewerNonce(page);
    await page.getByTestId('tool-front').click();
    await expect.poll(() => viewerNonce(page)).toBeGreaterThan(n0);
  });

  test('Roots makes the bone see-through; Present hides the panels', async ({ page }) => {
    await openWorkspace(page);
    await page.getByTestId('tool-roots').click();
    await expect(page.getByTestId('tool-roots')).toHaveAttribute('aria-pressed', 'true');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(await page.evaluate(() => (window as any).__jawview.viewerStore.getState().showRoots)).toBe(true);
    await page.getByTestId('tool-present').click();
    await expect(page.getByTestId('topbar')).toHaveCount(0);
    await expect(page.getByTestId('right-sidebar')).toHaveCount(0);
    await page.getByTestId('present-exit').click();
    await expect(page.getByTestId('topbar')).toBeVisible();
  });

  test('the language switch lives in Settings only and is remembered', async ({ page }) => {
    await openWorkspace(page);
    await expect(page.locator('[data-testid^="lang-"]')).toHaveCount(0);
    await page.goto('/settings');
    const before = await page.locator('body').innerText();
    await page.getByTestId('lang-ru').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await expect.poll(() => page.locator('body').innerText()).not.toBe(before);
    expect(await page.locator('body').innerText()).toMatch(/[а-яё]/i);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    // back to the system language (en-US in this browser)
    await page.getByTestId('lang-system').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test.describe('language from the system', () => {
  test.use({ locale: 'ky-KG' });
  test('a Kyrgyz system opens the app in Kyrgyz', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ky');
    await expect(page.getByTestId('nav-dashboard')).toHaveText('Башкы бет');
  });
});

test.describe('import', () => {
  test('DICOM file is rejected with a clear message', async ({ page }) => {
    await openWorkspace(page);
    const input = await importInput(page);
    await input.setInputFiles({ name: 'scan.dcm', mimeType: 'application/dicom', buffer: Buffer.from('DICM-not-really') });
    await submitImport(page);
    await expect(page.getByTestId('import-error')).toBeVisible();
  });

  test('PNG image is rejected (never becomes 3D anatomy)', async ({ page }) => {
    await openWorkspace(page);
    const input = await importInput(page);
    await input.setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]) });
    await submitImport(page);
    await expect(page.getByTestId('import-error')).toBeVisible();
  });

  test('ASCII STL opens as a non-demo case and nothing leaves the machine', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (url.startsWith('data:') || url.startsWith('blob:')) return;
      const host = new URL(url).hostname;
      if (host !== 'localhost' && host !== '127.0.0.1' && host !== '::1' && host !== '[::1]') external.push(url);
    });

    await openWorkspace(page);
    const input = await importInput(page);
    await input.setInputFiles({ name: 'tri.stl', mimeType: 'model/stl', buffer: Buffer.from(ASCII_STL) });
    await page.getByTestId('import-open').click();
    await expect.poll(async () => (await caseState(page)).currentCase?.isDemo).toBe(false);

    expect(external, `requests to non-local origins: ${external.join(', ')}`).toEqual([]);
  });
});

test.describe('AI Studio', () => {
  test('demo segmentation runs to completion', async ({ page }) => {
    await openWorkspace(page);
    // research demo: reachable from the "…" menu, not a workspace tab
    await expect(page.getByTestId('tab-ai')).toHaveCount(0);
    await page.getByTestId('more-menu').click();
    await page.getByTestId('menu-ai-studio').click();
    await page.getByTestId('ai-run').click();
    await expect(page.getByTestId('ai-status')).toContainText(/complet/i, { timeout: 15_000 });
  });
});

test.describe('patient mode (phone)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('Show Upper Jaw hides the lower jaw', async ({ page }) => {
    await page.goto('/patient');
    await waitForStore(page);
    await page.getByTestId('patient-show-upper').click();
    await expect.poll(async () => (await objectOf(page, 'lower-jaw'))?.visibility).toBe(false);
    expect((await objectOf(page, 'upper-jaw'))?.visibility).toBe(true);
  });
});
