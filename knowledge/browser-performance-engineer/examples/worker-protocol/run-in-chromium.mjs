// Test harness only (not app code). Serves ./out plus the repo's tfjs build, opens the
// page in headless Chromium via Playwright, prints window.__result.
// Usage: node run-in-chromium.mjs <outDir> <repoNodeModules>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const [outDir, nodeModules] = process.argv.slice(2).map((p) => path.resolve(p));
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const TFJS = '/nm/@tensorflow/tfjs/dist/tf.fesm.js';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.bin': 'application/octet-stream' };

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const [root, rel] = url.startsWith('/nm/') ? [nodeModules, url.slice(4)] : [outDir, url === '/' ? 'index.html' : url.slice(1)];
  const file = path.join(root, rel);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
  let body = fs.readFileSync(file);
  // Vite resolves the bare specifier in the real app; this tiny server does it for the demo.
  if (root === outDir && file.endsWith('.js')) body = body.toString().replaceAll("'@tensorflow/tfjs'", `'${TFJS}'`);
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }).end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch();
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[page ${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(base);
await page.waitForFunction(() => globalThis.__result, null, { timeout: 120_000 });
console.log('chromium', browser.version());
console.log(JSON.stringify(await page.evaluate(() => globalThis.__result), null, 2));
await browser.close();
server.close();
