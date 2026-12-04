import { defineConfig, devices } from '@playwright/test';

// Config per docs/plan.md section 7 (SR-060). Chromium only, trace off, one worker,
// 180 s per test because software WebGL is slow. Run with `npm run e2e` (--trace off).
export default defineConfig({
  testDir: './tests',
  // e2e specs are owned by qa-test-engineer, a11y specs by accessibility-compat-tester.
  testMatch: ['e2e/**/*.spec.ts', 'a11y/**/*.spec.ts'],
  timeout: 180_000,
  expect: { timeout: 30_000 },
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173/',
    trace: 'off', // project rule; also pass --trace off on the CLI
    acceptDownloads: true,
  },
  webServer: {
    command: 'npm run preview',
    url: 'http://127.0.0.1:4173/',
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
