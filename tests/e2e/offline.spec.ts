import { test, expect, ORIGIN_HOST, choose, enhanceAndWait, openSample } from './helpers';

// The guard in helpers.ts (auto fixture) already fails every test that touches another host.
// This spec makes the claim explicit for a full run, including model weights (self-hosted, PL-02).
test('a full enhance run contacts only 127.0.0.1:4173 (weights are self-hosted)', async ({ page }) => {
  const hosts = new Set<string>();
  const models: string[] = [];
  page.on('request', (req) => {
    if (!/^https?:/i.test(req.url())) return;
    const u = new URL(req.url());
    hosts.add(u.host);
    if (u.pathname.includes('/models/')) models.push(u.pathname);
  });
  await openSample(page, 'sample-1');
  await choose(page, '2×', 'Fast');
  await enhanceAndWait(page);

  expect([...hosts]).toEqual([ORIGIN_HOST]);
  expect(models.length, 'model weights fetched from /models/').toBeGreaterThan(0);
});
