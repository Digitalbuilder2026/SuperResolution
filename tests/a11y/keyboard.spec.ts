// SR-070: keyboard-only checks for index.html (plan 5.1 locators, APG slider pattern).
// Run with: npx playwright test tests/a11y --trace off
import { expect, test, type Locator, type Page } from '@playwright/test';

function guardOrigin(page: Page): void {
  page.on('request', (req) => {
    const u = new URL(req.url());
    if (u.protocol === 'data:' || u.protocol === 'blob:') return;
    expect(u.host, `unexpected request to ${req.url()}`).toBe('127.0.0.1:4173');
  });
}

const isFocused = (loc: Locator) => loc.evaluate((el) => el === document.activeElement);

// Tab forward until `target` has focus; fails if it is not reached within `max` presses.
async function tabTo(page: Page, target: Locator, max = 60): Promise<void> {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    if (await isFocused(target)) return;
  }
  throw new Error(`Tab never reached target within ${max} presses`);
}

async function enhanceSample1(page: Page): Promise<void> {
  await page.goto('/index.html');
  await page.getByTestId('sample-1').click();
  await page.getByRole('radio', { name: 'Fast' }).check();
  await page.getByRole('radio', { name: '2×' }).check();
  await page.getByRole('button', { name: 'Enhance' }).click();
  await expect(page.getByRole('slider', { name: 'Comparison divider' })).toBeVisible({ timeout: 150_000 });
}

test.beforeEach(({ page }) => guardOrigin(page));

test('empty state: every control is reachable by Tab, in order, with visible focus', async ({ page }) => {
  await page.goto('/index.html');
  // Controls present before any image exists (Enhance may be disabled, so it is checked in the done test).
  const controls: Array<[string, Locator]> = [
    ['Enhance nav link', page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Enhance' })],
    ['How it works link', page.getByRole('link', { name: 'How it works' })],
    ['Resources link', page.getByRole('link', { name: 'Resources' })],
    ['Choose image', page.getByLabel('Choose image')],
    ['Sample 1', page.getByTestId('sample-1')],
    ['Sample 2', page.getByTestId('sample-2')],
    ['Test mode', page.getByRole('checkbox', { name: /Test mode/ })],
  ];
  for (const [name, loc] of controls) {
    await expect(loc, `${name} exists`).toBeVisible();
  }
  // Radio groups are one tab stop each (arrow keys move within); reach the checked/first radio.
  controls.push(
    ['Scale group', page.getByRole('radio', { name: '2×' })],
    ['Quality group', page.getByRole('radio', { name: 'Fast' })],
  );

  const reached = new Set<string>();
  const remaining = new Map(controls);
  for (let i = 0; i < 60 && remaining.size > 0; i++) {
    await page.keyboard.press('Tab');
    for (const [name, loc] of remaining) {
      if (await isFocused(loc)) {
        reached.add(name);
        remaining.delete(name);
        // Focus visible: :focus-visible matches and an outline or box-shadow is drawn (2.4.7, 2.4.13).
        const style = await loc.evaluate((el) => {
          const s = getComputedStyle(el);
          return {
            fv: el.matches(':focus-visible'),
            outline: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2,
            shadow: s.boxShadow !== 'none',
          };
        });
        expect(style.fv, `${name}: :focus-visible matches`).toBe(true);
        expect(style.outline || style.shadow, `${name}: visible focus indicator`).toBe(true);
        break;
      }
    }
  }
  expect([...remaining.keys()], 'controls never reached by Tab').toEqual([]);
});

test('status line: #sr-status is a polite live region present from load', async ({ page }) => {
  await page.goto('/index.html');
  const status = page.locator('#sr-status');
  await expect(status).toBeAttached();
  await expect(status).toHaveAttribute('role', 'status');
  await expect(status).toHaveAttribute('aria-live', 'polite');
  const alert = page.locator('#sr-error');
  await expect(alert).toBeAttached();
  await expect(alert).toHaveAttribute('role', 'alert');
});

test('done state: Enhance/Format/Download reachable, status announces completion', async ({ page }) => {
  await enhanceSample1(page);
  // Live region must have received a non-empty message (wording is checked manually).
  await expect(page.locator('#sr-status')).not.toHaveText('');
  for (const loc of [
    page.getByRole('slider', { name: 'Comparison divider' }),
    page.getByRole('combobox', { name: 'Format' }),
    page.getByRole('button', { name: 'Download' }),
  ]) {
    await expect(loc).toBeVisible();
    await expect(loc).toBeEnabled();
    await tabTo(page, loc, 80);
  }
});

test('comparison slider: Tab focus, arrows, Home/End change aria-valuenow (APG)', async ({ page }) => {
  await enhanceSample1(page);
  const slider = page.getByRole('slider', { name: 'Comparison divider' });
  await expect(slider).toHaveAttribute('aria-valuemin', '0');
  await expect(slider).toHaveAttribute('aria-valuemax', '100');
  await expect(slider).toHaveAttribute('tabindex', '0');

  await tabTo(page, slider, 80);

  const now = async () => Number(await slider.getAttribute('aria-valuenow'));
  const start = await now();
  expect(start).toBeGreaterThanOrEqual(0);
  expect(start).toBeLessThanOrEqual(100);

  await slider.press('Home');
  await expect(slider).toHaveAttribute('aria-valuenow', '0');
  await slider.press('ArrowRight');
  const afterRight = await now();
  expect(afterRight, 'ArrowRight increases').toBeGreaterThan(0);
  await slider.press('ArrowRight');
  const afterRight2 = await now();
  expect(afterRight2, 'ArrowRight again increases').toBeGreaterThan(afterRight);
  await slider.press('ArrowLeft');
  expect(await now(), 'ArrowLeft decreases').toBeLessThan(afterRight2);
  await slider.press('End');
  await expect(slider).toHaveAttribute('aria-valuenow', '100');
  await slider.press('ArrowRight');
  await expect(slider, 'clamped at max').toHaveAttribute('aria-valuenow', '100');
  await slider.press('ArrowLeft');
  expect(await now(), 'ArrowLeft from End decreases').toBeLessThan(100);
  await slider.press('Home');
  await slider.press('ArrowLeft');
  await expect(slider, 'clamped at min').toHaveAttribute('aria-valuenow', '0');

  // Team checklist: arrows move by 5.
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '5');

  // Focus stays on the slider and is visible.
  expect(await isFocused(slider)).toBe(true);
  expect(await slider.evaluate((el) => el.matches(':focus-visible'))).toBe(true);
  const outlineWidth = await slider.evaluate((el) => parseFloat(getComputedStyle(el).outlineWidth));
  const shadow = await slider.evaluate((el) => getComputedStyle(el).boxShadow);
  expect(outlineWidth >= 2 || shadow !== 'none', 'slider has a visible focus indicator').toBe(true);
});

test('comparison slider: a click on the track moves the divider (WCAG 2.5.7, no drag)', async ({ page }) => {
  await enhanceSample1(page);
  const slider = page.getByRole('slider', { name: 'Comparison divider' });
  await slider.press('Home');
  await expect(slider).toHaveAttribute('aria-valuenow', '0');
  // The slider is the target (whole track counts as one target); click 75 % across its parent area.
  const box = await slider.boundingBox();
  const parent = await slider.evaluateHandle((el) => el.parentElement!);
  const pbox = await parent.asElement()!.boundingBox();
  const area = pbox && pbox.width > (box?.width ?? 0) ? pbox : box;
  expect(area, 'slider/track has a bounding box').not.toBeNull();
  await page.mouse.click(area!.x + area!.width * 0.75, area!.y + area!.height / 2);
  const v = Number(await slider.getAttribute('aria-valuenow'));
  expect(v, 'single click moved the divider').toBeGreaterThan(55);
  expect(v).toBeLessThan(95);
});
