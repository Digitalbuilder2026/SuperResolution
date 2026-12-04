import path from 'node:path';
import { test, expect, FIXTURES } from './helpers';

// Headings from docs/design/copy.md section 6.1.
const SVG_HEADING = /SVG files aren't supported\./;
const EMPTY_HEADING = /This file is empty\./;

for (const [label, file, heading] of [
  ['SVG saved as evil.png', 'evil.png', SVG_HEADING],
  ['zero-byte file', 'empty.png', EMPTY_HEADING],
] as const) {
  test(`${label} is rejected with an error message`, async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Choose image').setInputFiles(path.join(FIXTURES, file));

    const err = page.getByTestId('upload-error');
    await expect(err).toBeVisible();
    await expect(err).toHaveText(heading);
    await expect(page.locator('#sr-error')).toHaveAttribute('role', 'alert');
    await expect(page.getByTestId('result-size')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Enhance' })).toBeDisabled();
  });
}

test('SVG content is rejected even when named .png and typed image/png (bytes are sniffed)', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Choose image').setInputFiles({
    name: 'photo.png',
    mimeType: 'image/png',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
  });
  await expect(page.getByTestId('upload-error')).toHaveText(SVG_HEADING);
});
