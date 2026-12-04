import { test, expect, choose, enhanceAndWait, openSample, parseSize, imageSize, sampleFiles } from './helpers';
import { readFileSync } from 'node:fs';

// Sample images are 128 px on the long side (plan section 7), so 2x gives 256 px.
test('sample 1, Fast, 2x: result is 2x the input, timings shown, second run says cached', async ({ page }) => {
  await openSample(page, 'sample-1');
  await choose(page, '2×', 'Fast');
  await enhanceAndWait(page);

  const size = parseSize((await page.getByTestId('result-size').textContent()) ?? '');
  const inputs = sampleFiles().map((f) => imageSize(readFileSync(f)));
  expect(inputs.length).toBeGreaterThanOrEqual(2);
  expect(inputs.map((s) => `${s.width * 2}x${s.height * 2}`)).toContain(`${size.width}x${size.height}`);
  expect(Math.max(size.width, size.height)).toBe(256);

  await expect(page.getByTestId('time-load')).toHaveText(/Model load: \d+(\.\d+)? (ms|s)/);
  await expect(page.getByTestId('time-enhance')).toHaveText(/Enhance: \d+(\.\d+)? (ms|s)/);

  // Second run with the same model: the model is already loaded, so the timing reads "(cached)".
  await enhanceAndWait(page);
  await expect(page.getByTestId('time-load')).toHaveText(/Model load: 0 ms \(cached\)/);
  await expect(page.getByTestId('time-enhance')).toHaveText(/Enhance: \d+(\.\d+)? (ms|s)/);
});

test('sample 2 uploaded as a file, Balanced, 2x: done, slider moves by keyboard', async ({ page }) => {
  const file = sampleFiles()[1]; // second committed sample = sample-2
  await page.goto('/');
  await page.getByLabel('Choose image').setInputFiles(file);
  await expect(page.getByRole('button', { name: 'Enhance' })).toBeEnabled();
  await choose(page, '2×', 'Balanced');
  await enhanceAndWait(page);

  const input = imageSize(readFileSync(file));
  expect(parseSize((await page.getByTestId('result-size').textContent()) ?? '')).toEqual({
    width: input.width * 2,
    height: input.height * 2,
  });

  const slider = page.getByRole('slider', { name: 'Comparison divider' });
  await slider.focus();
  await slider.press('Home');
  const atHome = Number(await slider.getAttribute('aria-valuenow'));
  await slider.press('End');
  const atEnd = Number(await slider.getAttribute('aria-valuenow'));
  expect(atEnd).toBeGreaterThan(atHome);
  await slider.press('Home');
  await slider.press('ArrowRight');
  expect(Number(await slider.getAttribute('aria-valuenow'))).toBeGreaterThan(atHome);
  await slider.press('ArrowLeft');
  expect(Number(await slider.getAttribute('aria-valuenow'))).toBe(atHome);
});
