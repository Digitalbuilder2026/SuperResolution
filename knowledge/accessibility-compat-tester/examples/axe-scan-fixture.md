# Example: axe scan of a broken vs fixed fixture

File: `axe-scan-fixture.cjs` (same folder). `.cjs` because the repo `package.json` has `"type": "module"`.

## What it shows
- How to inject `axe-core` (from npm, `axe.source`) into a page with plain Playwright and run it with
  WCAG A/AA tags, **including `wcag22aa`** (the Playwright docs example lists only up to `wcag21aa`).
- A fixture with two deliberate bugs, the shape of a mini export panel:
  - icon-only Download button with no accessible name -> `button-name`, SC 4.1.2;
  - enhanced preview `<img>` with no `alt` -> `image-alt`, SC 1.1.1.
- The fixed version (`aria-label="Download enhanced image"`, `alt="Enhanced 4x"`) has zero serious/critical.
- The gate used by the team: fail only on `impact` `serious` or `critical`; still print everything.

## How this maps to the real e2e suite
In `tests/e2e/` use `@axe-core/playwright` instead of manual injection:
```js
const results = await new AxeBuilder({ page })
  .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
  .analyze();
expect(results.violations.filter(v => ['serious', 'critical'].includes(v.impact))).toEqual([]);
```
Scan each UI state (empty, file loaded, processing, done, error) after waiting for it; axe only sees the
current DOM. Adding `@axe-core/playwright` to the repo needs `npm i --save-exact` by the owner of
`package.json` (not done here).

## Verified
Environment: Node v22.23.5, Playwright 1.63.0 (global, `/opt/node-tools`), axe-core 4.14.1 installed with
`npm i --save-exact axe-core` in the scratch folder (not the repo). Run on 2026-12-04.

Command (from this folder):
```
NODE_PATH=/tmp/claude-0/s/384962249436/scratchpad/knowledge-work/accessibility-compat-tester/node_modules:/opt/node-tools/node_modules node axe-scan-fixture.cjs; echo "exit=$?"
```
Output:
```
axe-core 4.14.1, chromium 158.0.8127.88

[broken] violations: 2, serious/critical: 2
  - button-name (critical) [wcag412] -> #download
  - image-alt (critical) [wcag111] -> img

[fixed] violations: 0, serious/critical: 0

RESULT: PASS (violation detected on broken page; 0 serious/critical on fixed page)
exit=0
```
Only Chromium was run; Firefox and WebKit binaries are not installed in this environment.
