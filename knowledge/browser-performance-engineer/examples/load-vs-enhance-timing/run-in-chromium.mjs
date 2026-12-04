// Test harness only: static server for this folder (/) and node_modules (/nm/), then
// headless Chromium via Playwright; prints window.__result.
// Usage: node run-in-chromium.mjs <exampleDir> <repoNodeModules> [page]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const [dir, nodeModules] = process.argv.slice(2, 4).map((p) => path.resolve(p));
const pageName = process.argv[4] ?? 'timing.html';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const [root, rel] = url.startsWith('/nm/') ? [nodeModules, url.slice(4)] : [dir, url.slice(1)];
  const file = path.join(root, rel);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

const browser = await chromium.launch();
const page = await browser.newPage();
const failed = [];
page.on('requestfailed', (r) => failed.push(r.url()));
page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/${pageName}`);
await page.waitForFunction(() => window.__result, null, { timeout: 300_000 });
console.log('chromium', browser.version());
console.log(JSON.stringify(await page.evaluate(() => window.__result), null, 2));
if (failed.length) console.log('failed requests:', failed);
await browser.close();
server.close();
