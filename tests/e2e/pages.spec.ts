import { test, expect } from './helpers';

test('How it works opens from the header and marks itself current', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'How it works' }).click();
  await expect(page).toHaveURL(/how-it-works\.html$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'How it works' })).toHaveAttribute('aria-current', 'page');
});

test('Resources opens from the header and lists the GitHub repo and the CourseLabs catalog', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Resources' }).click();
  await expect(page).toHaveURL(/resources\.html$/);
  await expect(page.getByRole('link', { name: 'Resources' })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('a[href^="https://github.com/Digitalbuilder2026/SuperResolution"]').first()).toBeVisible();
  await expect(page.locator('a[href*="courselabs" i]').first()).toBeVisible();
});
