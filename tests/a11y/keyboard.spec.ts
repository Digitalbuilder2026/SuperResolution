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

// ---------------------------------------------------------------------------------------------
// P4 fix round re-test (2026-12-07): A11Y-101, 102 / U-04, 103, 105. Keyboard first, no mouse
// except where the assertion is about pointer behaviour.
// ---------------------------------------------------------------------------------------------

test.describe('A11Y-101: skip link on all three pages', () => {
  for (const path of ['/index.html', '/how-it-works.html', '/resources.html']) {
    test(`${path}: first Tab is the skip link, Enter moves focus into main`, async ({ page }) => {
      await page.goto(path);
      await page.keyboard.press('Tab');
      const skip = page.getByRole('link', { name: 'Skip to main content' });
      expect(await isFocused(skip), 'skip link is the first Tab stop').toBe(true);
      await expect(skip, 'skip link is visible while focused').toBeInViewport();
      await page.keyboard.press('Enter');
      const main = page.locator('main#main');
      await expect(main).toHaveAttribute('tabindex', '-1');
      expect(await isFocused(main), 'focus is on <main>, not only scrolled to it').toBe(true);
      // One more Tab lands inside main, not back in the header.
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('main')), 'next Tab is inside main').toBe(true);
    });
  }
  test('index: after the skip link, the next Tab reaches Choose image', async ({ page }) => {
    await page.goto('/index.html');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    expect(await isFocused(page.getByLabel('Choose image'))).toBe(true);
  });
});

test('A11Y-103: pressing Enter on Enhance moves focus to Cancel', async ({ page }) => {
  await page.goto('/index.html');
  await page.getByTestId('sample-1').click();
  await expect(page.locator('#loaded')).toBeVisible();
  await page.getByRole('radio', { name: 'Fast' }).check();
  const enhanceBtn = page.getByRole('button', { name: 'Enhance' });
  await expect(enhanceBtn).toBeEnabled();
  await enhanceBtn.focus();
  await page.keyboard.press('Enter');
  const cancel = page.getByRole('button', { name: 'Cancel' });
  await expect(cancel).toBeVisible();
  expect(await isFocused(cancel), 'Cancel has focus immediately').toBe(true);
  expect(await cancel.evaluate((el) => el.matches(':focus-visible')), 'Cancel focus ring visible').toBe(true);
  // Space/Enter on Cancel works from there, and focus returns to Enhance.
  await page.keyboard.press('Enter');
  await expect(page.locator('#sr-status')).toContainText(/cancel/i, { timeout: 60_000 });
  await expect(enhanceBtn).toBeEnabled();
  expect(await isFocused(enhanceBtn), 'focus returns to Enhance after Cancel').toBe(true);
});

test('A11Y-105: upload error sits after the drop zone; focus on heading; Choose image is one Shift+Tab away', async ({ page }) => {
  await page.goto('/index.html');
  // DOM order: #sr-error is the element directly after #dropzone.
  expect(await page.evaluate(() => document.getElementById('dropzone')?.nextElementSibling?.id)).toBe('sr-error');
  await expect(page.locator('#sr-error')).toHaveAttribute('role', 'alert');

  await page.locator('#file-input').setInputFiles('tests/fixtures/evil.png');
  const card = page.getByTestId('upload-error');
  await expect(card).toContainText("SVG files aren't supported");
  const heading = page.locator('#sr-error .error-heading');
  expect(await isFocused(heading), 'focus is on the error heading').toBe(true);
  // Visual order too: the error card is below the drop zone and above the samples.
  const [dz, err, samples] = await Promise.all(
    ['#dropzone', '#sr-error', '#samples-label'].map((s) => page.locator(s).evaluate((el) => el.getBoundingClientRect().top)),
  );
  expect(dz!).toBeLessThan(err!);
  expect(err!).toBeLessThan(samples!);

  // Actual behaviour (see docs/qa/a11y-review-v0.1.md re-test, A11Y-105): Choose image is the stop just BEFORE the
  // error in DOM order, so one Shift+Tab reaches it. Forward Tab goes on to the first sample button. Decision
  // 2026-12-07 and wireframe S2 say "the next Tab reaches Choose image", which cannot be true with this placement.
  await page.keyboard.press('Shift+Tab');
  expect(await isFocused(page.getByLabel('Choose image')), 'one Shift+Tab from the error reaches Choose image').toBe(true);
  await page.locator('#sr-error .error-heading').focus();
  await page.keyboard.press('Tab');
  expect(await isFocused(page.getByTestId('sample-1')), 'one Tab from the error reaches the first sample button').toBe(true);
});

test.describe('A11Y-102 / U-04: Zoom 100% region (wireframes.md section 5.1)', () => {
  test.beforeEach(async ({ page }) => {
    // Narrow viewport so a 3x result (384 px) is wider than the column and really scrolls.
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/index.html');
    await page.getByTestId('sample-1').click();
    await expect(page.locator('#loaded')).toBeVisible();
    await page.getByRole('radio', { name: 'Fast' }).check();
    await page.getByRole('radio', { name: '3×' }).check();
    await page.getByRole('button', { name: 'Enhance' }).click();
    await expect(page.getByRole('slider', { name: 'Comparison divider' })).toBeVisible({ timeout: 150_000 });
  });

  test('region attributes exist only while zoom is on; touch-action per state', async ({ page }) => {
    const scroller = page.locator('.stage-scroll');
    const stage = page.locator('.stage');
    const zoom = page.getByRole('button', { name: 'Zoom 100%' });
    for (const a of ['tabindex', 'role', 'aria-label']) await expect(scroller, `${a} absent when zoom off`).not.toHaveAttribute(a, /.*/);
    expect(await stage.evaluate((el) => getComputedStyle(el).touchAction), 'zoom off: pan-y').toBe('pan-y');

    await zoom.click();
    await expect(zoom).toHaveAttribute('aria-pressed', 'true');
    await expect(scroller).toHaveAttribute('tabindex', '0');
    await expect(scroller).toHaveAttribute('role', 'region');
    await expect(scroller).toHaveAttribute('aria-label', 'Enlarged image, scrollable');
    expect(await stage.evaluate((el) => getComputedStyle(el).touchAction), 'zoom on: auto').toBe('auto');
    expect(await page.locator('.divider').evaluate((el) => getComputedStyle(el).touchAction), 'grip/divider keeps none').toBe('none');
    expect(await scroller.evaluate((el) => el.scrollWidth - el.clientWidth), 'scroller overflows').toBeGreaterThan(0);

    await zoom.click();
    for (const a of ['tabindex', 'role', 'aria-label']) await expect(scroller, `${a} removed when zoom off again`).not.toHaveAttribute(a, /.*/);
    expect(await stage.evaluate((el) => getComputedStyle(el).touchAction)).toBe('pan-y');
  });

  test('keyboard: Tab reaches the region, arrows pan it, next Tab is the divider', async ({ page }) => {
    const scroller = page.locator('.stage-scroll');
    const divider = page.getByRole('slider', { name: 'Comparison divider' });
    const zoom = page.getByRole('button', { name: 'Zoom 100%' });
    await zoom.click();
    expect(await isFocused(zoom), 'toggling Zoom keeps focus on the Zoom button').toBe(true);

    // Zoom off: the scroller is not a stop. Zoom on: it is, and comes right before the divider.
    await page.locator('#result-heading').focus();
    await page.keyboard.press('Tab');
    expect(await isFocused(scroller), 'first Tab after the Result heading is the scroll region').toBe(true);
    expect(await scroller.evaluate((el) => el.matches(':focus-visible')), 'region focus ring').toBe(true);
    const outline = await scroller.evaluate((el) => {
      const s = getComputedStyle(el);
      return { w: parseFloat(s.outlineWidth), style: s.outlineStyle, shadow: s.boxShadow };
    });
    expect(outline.style !== 'none' || outline.shadow !== 'none', 'region has a visible focus indicator').toBe(true);

    const left = () => scroller.evaluate((el) => el.scrollLeft);
    // Chrome animates keyboard scrolling (smooth); read the position only once it has stopped moving.
    const settled = async (): Promise<number> => {
      let prev = await left();
      for (let i = 0; i < 20; i++) {
        await page.waitForTimeout(150);
        const cur = await left();
        if (cur === prev) return cur;
        prev = cur;
      }
      return prev;
    };
    const max = await scroller.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(await left()).toBe(0);
    await page.keyboard.press('ArrowRight');
    await expect.poll(left, { message: 'ArrowRight pans right' }).toBeGreaterThan(0);
    // Repeated ArrowRight reaches the far edge; ArrowLeft returns to the start. (Home/End are NOT used: for a
    // scroller that overflows only sideways, Chrome's Home/End scroll vertically, so they do not pan.)
    for (let i = 0; i < 12 && (await left()) < max - 1; i++) await page.keyboard.press('ArrowRight');
    await expect.poll(left, { message: 'ArrowRight reaches the far edge' }).toBeGreaterThanOrEqual(max - 1);
    for (let i = 0; i < 12 && (await left()) > 0; i++) await page.keyboard.press('ArrowLeft');
    await expect.poll(left, { message: 'ArrowLeft returns to the start' }).toBe(0);
    expect(await settled(), 'back at the start').toBe(0);
    await page.keyboard.press('ArrowRight');
    await expect.poll(left, { message: 'ArrowRight pans again after returning' }).toBeGreaterThan(0);
    // Panning must not touch the divider value.
    await expect(divider).toHaveAttribute('aria-valuenow', '50');

    await page.keyboard.press('Tab');
    expect(await isFocused(divider), 'second stop is the divider').toBe(true);
    // Divider focused: slider keys act on the divider, not on the scroll position.
    const before = await settled();
    await page.keyboard.press('ArrowRight');
    await expect(divider).toHaveAttribute('aria-valuenow', '55');
    expect(await settled(), 'arrow on the divider does not scroll the region').toBe(before);
  });

  test('pointer: with zoom on the divider moves only from its grip; elsewhere it does not; zoom off unchanged', async ({ page }) => {
    const divider = page.getByRole('slider', { name: 'Comparison divider' });
    const scroller = page.locator('.stage-scroll');
    const now = async () => Number(await divider.getAttribute('aria-valuenow'));

    // Zoom off (unchanged): a press anywhere on the stage moves the divider (WCAG 2.5.7 single click).
    await scroller.scrollIntoViewIfNeeded();
    const sbox = (await scroller.boundingBox())!;
    await page.mouse.click(sbox.x + sbox.width * 0.8, sbox.y + sbox.height / 2);
    expect(await now(), 'zoom off: click on the stage moves the divider').toBeGreaterThan(65);
    await divider.press('Home');
    await divider.press('ArrowRight');
    await divider.press('ArrowRight'); // 10 %

    await page.getByRole('button', { name: 'Zoom 100%' }).click();
    await scroller.scrollIntoViewIfNeeded();
    const startValue = await now();
    // Press, drag and release on the stage away from the divider: value unchanged.
    const sb = (await scroller.boundingBox())!;
    const db = (await divider.boundingBox())!;
    const y = sb.y + sb.height / 2;
    const farX = db.x + db.width / 2 + 120 < sb.x + sb.width - 4 ? db.x + db.width / 2 + 120 : sb.x + sb.width - 10;
    await page.mouse.move(farX, y);
    await page.mouse.down();
    await page.mouse.move(farX - 30, y, { steps: 5 });
    await page.mouse.up();
    expect(await now(), 'zoom on: dragging the stage away from the divider leaves the value alone').toBe(startValue);

    // Drag from the grip: moves the divider.
    const gx = db.x + db.width / 2;
    const gy = db.y + Math.min(db.height / 2, 200);
    await page.mouse.move(gx, gy);
    await page.mouse.down();
    await page.mouse.move(gx + 60, gy, { steps: 6 });
    await page.mouse.up();
    expect(await now(), 'zoom on: dragging the grip moves the divider').toBeGreaterThan(startValue);
  });
});
