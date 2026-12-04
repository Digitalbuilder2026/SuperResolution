# Playwright: Accessibility testing
Source: https://playwright.dev/docs/accessibility-testing
Retrieved: 2026-12-04
Applies to: Playwright Test docs (stable channel on retrieval date) with `@axe-core/playwright`

## Key points
- Uses `@axe-core/playwright`: `await new AxeBuilder({ page }).analyze()` returns axe results;
  the docs assert `violations` equals `[]`.
- `analyze()` scans the page **in its current state**. Interact and `waitFor()` the target state first.
- `.include(selector)` limits a scan; `.exclude(selector)` skips an element **and all its descendants** for
  **all** rules, so use it sparingly.
- `.withTags([...])` limits to WCAG-tagged rules. The docs example uses `wcag2a, wcag2aa, wcag21a, wcag21aa`
  (it does not list `wcag22aa`).
- `.disableRules(['rule-id'])` turns off a known noisy rule temporarily.
- For known issues, snapshot a small **fingerprint** (rule id + targets), not the whole `violations` array,
  which contains HTML snippets and breaks on unrelated changes.
- Attach full results with `testInfo.attach()` for debugging.
- Share config through a fixture (`makeAxeBuilder`).
- Disclaimer from the page: automated checks find only some problems; combine with manual assessment and
  inclusive user testing.

## What this means for SuperResolution
- Make a shared `makeAxeBuilder` fixture in `tests/e2e/` with tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`.
- Gate: no `serious`/`critical` violations (team rule). Log lower impacts in `docs/qa/a11y.md`.
- Scan each state: empty, file rejected, downloading model, processing, done (slider visible), error, PSNR Test mode.
- No blanket `exclude()`; any `disableRules()` needs an issue ID and an owner.
- Run with `--trace off` per repo rule.
