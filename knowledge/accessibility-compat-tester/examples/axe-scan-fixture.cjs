// Example 1: axe-core scan of a deliberately broken fixture and its fixed version.
// Run: NODE_PATH=<dir with axe-core>/node_modules:<dir with playwright>/node_modules node axe-scan-fixture.cjs
// Exits 1 if the fixed page still has serious/critical violations, or if the broken page shows none.
const { chromium } = require('playwright');
const axe = require('axe-core');

// Mini upload + export panel. BROKEN: icon-only Download button has no accessible name
// (WCAG 4.1.2), and the enhanced preview image has no alt (WCAG 1.1.1).
const broken = `<!doctype html><html lang="en"><head><title>Fixture - broken</title></head><body>
<main><h1>Enhance image</h1>
  <label for="file">Choose image</label><input id="file" type="file" accept="image/png,image/jpeg,image/webp">
  <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="64" height="64">
  <button id="download"><svg width="24" height="24" aria-hidden="true"><rect width="24" height="24"/></svg></button>
</main></body></html>`;

// FIXED: button gets an accessible name, image gets meaningful alt text.
const fixed = broken
  .replace('Fixture - broken', 'Fixture - fixed')
  .replace('<img src=', '<img alt="Enhanced 4x" src=')
  .replace('<button id="download">', '<button id="download" aria-label="Download enhanced image">');

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function scan(page, html) {
  await page.setContent(html);
  await page.addScriptTag({ content: axe.source });
  return page.evaluate((tags) => window.axe.run(document, { runOnly: { type: 'tag', values: tags } }), TAGS);
}

const blocking = (r) => r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  console.log(`axe-core ${axe.version}, ${browser.browserType().name()} ${browser.version()}`);
  let ok = true;
  for (const [name, html, expectBlocking] of [['broken', broken, true], ['fixed', fixed, false]]) {
    const r = await scan(page, html);
    console.log(`\n[${name}] violations: ${r.violations.length}, serious/critical: ${blocking(r).length}`);
    for (const v of r.violations) {
      const sc = v.tags.filter((t) => /^wcag\d{3,}$/.test(t)).join(',');
      console.log(`  - ${v.id} (${v.impact}) [${sc}] -> ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
    }
    if (expectBlocking !== blocking(r).length > 0) ok = false;
  }
  await browser.close();
  console.log(ok ? '\nRESULT: PASS (violation detected on broken page; 0 serious/critical on fixed page)' : '\nRESULT: FAIL');
  process.exit(ok ? 0 : 1);
})();
