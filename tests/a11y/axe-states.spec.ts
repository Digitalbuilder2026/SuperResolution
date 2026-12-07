// SR-070 (P4 review): axe-core scans of every UI state in BOTH colour schemes.
// States: empty, image loaded, rejected upload (error), result shown, Test mode table shown,
// plus how-it-works and resources. Dark = page.emulateMedia({ colorScheme: 'dark' }).
// Gate: zero serious/critical (team rule). Lower impacts are annotated on the test and logged in
// docs/qa/a11y-review-v0.1.md. `incomplete` (needs review) is attached, never ignored.
// Run with: npx playwright test tests/a11y/axe-states.spec.ts --trace off
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const EVIL = 'tests/fixtures/evil.png'; // SVG renamed .png: rejected as 'svg'

function guardOrigin(page: Page): void {
  page.on('request', (req) => {
    const u = new URL(req.url());
    if (u.protocol === 'data:' || u.protocol === 'blob:') return;
    expect(u.host, `unexpected request to ${req.url()}`).toBe('127.0.0.1:4173');
  });
}

type Scheme = 'light' | 'dark';

/** Scan the current DOM in light, then dark. No exclude(), no disableRules(). */
async function scanBothSchemes(page: Page, testInfo: TestInfo, state: string): Promise<void> {
  for (const scheme of ['light', 'dark'] as Scheme[]) {
    await page.emulateMedia({ colorScheme: scheme });
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const name = `${state} [${scheme}]`;
    await testInfo.attach(`axe-${state}-${scheme}.json`, {
      body: JSON.stringify({ violations: results.violations, incomplete: results.incomplete }, null, 2),
      contentType: 'application/json',
    });
    const fp = (impacts: string[]) =>
      results.violations
        .filter((v) => impacts.includes(String(v.impact)))
        .map((v) => ({
          rule: v.id,
          impact: v.impact,
          sc: v.tags.filter((t) => /^wcag\d{3,}$/.test(t)),
          targets: v.nodes.map((n) => n.target.join(' ')),
        }));
    const lower = fp(['moderate', 'minor']);
    if (lower.length) testInfo.annotations.push({ type: `axe-lower-impact ${name}`, description: JSON.stringify(lower) });
    if (results.incomplete.length) {
      testInfo.annotations.push({
        type: `axe-incomplete ${name}`,
        description: results.incomplete.map((v) => `${v.id}(${v.nodes.length})`).join(', '),
      });
    }
    expect(fp(['serious', 'critical']), `serious/critical axe violations on ${name}`).toEqual([]);
  }
}

async function enhance(page: Page, testMode: boolean): Promise<void> {
  await page.goto('/index.html');
  await page.getByTestId('sample-1').click();
  await expect(page.locator('#loaded')).toBeVisible();
  await page.getByRole('radio', { name: 'Fast' }).check();
  await page.getByRole('radio', { name: '2×' }).check();
  if (testMode) await page.getByRole('checkbox', { name: /Test mode/ }).check();
  await page.getByRole('button', { name: 'Enhance' }).click();
  await expect(page.getByRole('slider', { name: 'Comparison divider' })).toBeVisible({ timeout: 150_000 });
}

test.describe('axe states, light + dark (WCAG 2.2 A/AA)', () => {
  test.beforeEach(({ page }) => guardOrigin(page));

  test('index: empty', async ({ page }, testInfo) => {
    await page.goto('/index.html');
    await expect(page.getByLabel('Choose image')).toBeAttached();
    await scanBothSchemes(page, testInfo, 'index-empty');
  });

  test('index: image loaded (sample, not yet enhanced)', async ({ page }, testInfo) => {
    await page.goto('/index.html');
    await page.getByTestId('sample-1').click();
    await expect(page.locator('#loaded')).toBeVisible();
    await expect(page.locator('#sr-status')).toContainText('Sample loaded');
    await scanBothSchemes(page, testInfo, 'index-loaded');
  });

  test('index: loaded with honesty warning (48x40 PNG)', async ({ page }, testInfo) => {
    await page.goto('/index.html');
    await page.locator('#file-input').setInputFiles('tests/fixtures/tiny-48x40.png');
    await expect(page.getByTestId('honesty-warning')).toBeVisible();
    await scanBothSchemes(page, testInfo, 'index-honesty');
  });

  test('index: error (rejected upload)', async ({ page }, testInfo) => {
    await page.goto('/index.html');
    await page.locator('#file-input').setInputFiles(EVIL);
    await expect(page.getByTestId('upload-error')).toContainText("SVG files aren't supported");
    await scanBothSchemes(page, testInfo, 'index-error');
  });

  test('index: result shown (slider, toolbar, export)', async ({ page }, testInfo) => {
    await enhance(page, false);
    await scanBothSchemes(page, testInfo, 'index-result');
    // JPEG selected shows the export-quality range as well.
    await page.getByRole('combobox', { name: 'Format' }).selectOption('jpeg');
    await expect(page.getByRole('slider', { name: 'Export quality' })).toBeVisible();
    await scanBothSchemes(page, testInfo, 'index-result-jpeg');
  });

  test('index: Test mode table shown', async ({ page }, testInfo) => {
    await enhance(page, true);
    await expect(page.getByTestId('metrics-table')).toBeVisible();
    await scanBothSchemes(page, testInfo, 'index-testmode');
  });

  test('how-it-works', async ({ page }, testInfo) => {
    await page.goto('/how-it-works.html');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await scanBothSchemes(page, testInfo, 'how-it-works');
  });

  test('resources', async ({ page }, testInfo) => {
    await page.goto('/resources.html');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await scanBothSchemes(page, testInfo, 'resources');
  });
});
