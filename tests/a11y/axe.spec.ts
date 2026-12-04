// SR-070: axe-core scans (WCAG 2.2 A/AA) of the three pages.
// Locators come from docs/plan.md section 5.1. Gate: zero serious/critical violations
// (team rule); lower impacts are attached to the report and logged in docs/qa/a11y.md.
// Run with: npx playwright test tests/a11y --trace off
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// Only the app's own origin may be requested (plan 7, spec 9).
function guardOrigin(page: Page): void {
  page.on('request', (req) => {
    const u = new URL(req.url());
    if (u.protocol === 'data:' || u.protocol === 'blob:') return;
    expect(u.host, `unexpected request to ${req.url()}`).toBe('127.0.0.1:4173');
  });
}

// Shared builder: no blanket exclude(), no disableRules() (a11y checklist rule).
function makeAxeBuilder(page: Page): AxeBuilder {
  return new AxeBuilder({ page }).withTags(TAGS);
}

async function expectNoBlocking(page: Page, testInfo: TestInfo, name: string): Promise<void> {
  const results = await makeAxeBuilder(page).analyze();
  await testInfo.attach(`axe-${name}.json`, {
    body: JSON.stringify(results, null, 2),
    contentType: 'application/json',
  });
  const blocking = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  // Fingerprint (rule id + targets) keeps the failure message short and readable.
  const fingerprint = blocking.map((v) => ({
    rule: v.id,
    impact: v.impact,
    sc: v.tags.filter((t) => /^wcag\d{3,}$/.test(t)),
    targets: v.nodes.map((n) => n.target.join(' ')),
    help: v.helpUrl,
  }));
  expect(fingerprint, `serious/critical axe violations on ${name}`).toEqual([]);
}

test.describe('axe: WCAG 2.2 A/AA', () => {
  test.beforeEach(({ page }) => guardOrigin(page));

  test('index.html, empty state', async ({ page }, testInfo) => {
    await page.goto('/index.html');
    await expect(page.getByLabel('Choose image')).toBeAttached();
    await expect(page.locator('#sr-status')).toBeAttached();
    await expectNoBlocking(page, testInfo, 'index-empty');
  });

  test('index.html, done state (sample 1, Fast, 2x)', async ({ page }, testInfo) => {
    await page.goto('/index.html');
    await page.getByTestId('sample-1').click();
    await page.getByRole('radio', { name: 'Fast' }).check();
    await page.getByRole('radio', { name: '2×' }).check();
    await page.getByRole('button', { name: 'Enhance' }).click();
    // Done = compare slider and result size visible (no waitForTimeout).
    await expect(page.getByRole('slider', { name: 'Comparison divider' })).toBeVisible({ timeout: 150_000 });
    await expect(page.getByTestId('result-size')).toContainText('px');
    await expectNoBlocking(page, testInfo, 'index-done');
  });

  test('how-it-works.html', async ({ page }, testInfo) => {
    await page.goto('/how-it-works.html');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoBlocking(page, testInfo, 'how-it-works');
  });

  test('resources.html', async ({ page }, testInfo) => {
    await page.goto('/resources.html');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoBlocking(page, testInfo, 'resources');
  });
});
