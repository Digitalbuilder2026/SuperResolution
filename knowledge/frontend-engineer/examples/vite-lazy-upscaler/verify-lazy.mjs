// Serves dist/ under a nested path and checks: relative URLs resolve, engine chunk is lazy.
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');

const PREFIX = 'http://space.test/spaces/someone/some-app/';
const browser = await chromium.launch();
const page = await browser.newPage();
const requested = [];
await page.route('http://space.test/**', async (route) => {
  const url = route.request().url();
  requested.push(url.replace(PREFIX, ''));
  if (!url.startsWith(PREFIX)) return route.fulfill({ status: 404, body: 'outside base' });
  const rel = url.slice(PREFIX.length) || 'index.html';
  try {
    const body = await readFile(new URL(`./dist/${rel}`, import.meta.url));
    const type = rel.endsWith('.js') ? 'text/javascript' : 'text/html';
    return route.fulfill({ contentType: type, body });
  } catch { return route.fulfill({ status: 404, body: 'missing' }); }
});
await page.route('https://**', (r) => r.abort()); // no third-party network in this check

await page.goto(PREFIX);
await page.waitForLoadState('networkidle');
const beforeClick = [...requested];
console.log('before click:', beforeClick);
assert.ok(!beforeClick.some((u) => u.includes('engine-')), 'engine chunk must not load at startup');

await page.click('#enhance');
await page.waitForFunction(() => /Engine ready|Could not/.test(document.querySelector('#status')?.textContent ?? ''), null, { timeout: 60000 });
const text = await page.textContent('#status');
console.log('after click: ', requested.filter((u) => !beforeClick.includes(u)));
console.log('status text: ', text);
assert.match(text ?? '', /^Engine ready: tfjs 4\.11\.0/);
assert.ok(requested.some((u) => u.includes('engine-')), 'engine chunk loads on demand');
assert.ok(requested.every((u) => !u.startsWith('http')), 'every request stayed under the nested base');
await browser.close();
console.log('ALL LAZY-LOAD CHECKS PASSED');
