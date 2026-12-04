# Example: accessibility / compatibility findings report (house format)

This is a **sample** that shows the format. The findings below come from the fixtures in this folder,
not from the real app (the app is not built yet as of 2026-12-04). In the real project, findings go to
`docs/qa/a11y.md` (WCAG) and `docs/qa/compat.md` (browser matrix).

---

## A11y audit: export panel and compare slider (fixture build)
- Date: 2026-12-04
- Target: WCAG 2.2 AA
- Tools: axe-core 4.14.1 via Playwright 1.63.0 (tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa); keyboard-only pass
- Browsers actually run: Chromium 158.0.8127.88 (headless). Not run: Firefox, WebKit (not installed), real iOS/Android devices, screen readers.

### Summary
| ID | Severity | WCAG SC / browser | Title | Owner | Status |
|---|---|---|---|---|---|
| A11Y-001 | blocker | 4.1.2 Name, Role, Value (A) | Download button has no accessible name | frontend-engineer | fixed in fixture, verified |
| A11Y-002 | major | 1.1.1 Non-text Content (A) | Enhanced preview image has no `alt` | frontend-engineer | fixed in fixture, verified |
| A11Y-003 | major | 2.5.7 Dragging Movements (AA) | Compare divider must move by click/tap, not only drag | frontend-engineer (spec: ux-ui-designer) | requirement; passes in fixture |
| COMPAT-001 | minor | Firefox, Safari | Slider keyboard test not yet run outside Chromium | qa-test-engineer / devops-release-engineer | open |

Severity scale: **blocker** = a user group cannot complete upload, enhance, compare or export;
**major** = possible but with real difficulty, or a clear AA failure; **minor** = friction or best practice.
axe `critical`/`serious` map to blocker/major by default; the tester can change the mapping with a reason.

### A11Y-001: Download button has no accessible name
- **Severity:** blocker. A screen reader user hears only "button" and cannot find export.
- **WCAG:** 4.1.2 Name, Role, Value (Level A). axe rule `button-name`, impact `critical`.
- **Where:** `#download` (icon-only `<button>` with an `aria-hidden` SVG).
- **Steps to reproduce:**
  1. Load the fixture (`examples/axe-scan-fixture.cjs`, `broken` page).
  2. Run axe with WCAG A/AA tags, or Tab to the button with NVDA/VoiceOver on.
  3. Observed: `button-name` violation; announced as "button" with no name.
- **Expected:** name "Download enhanced image" (or visible text "Download").
- **Fix:** add visible text or `aria-label`. If an icon is kept, the visible label and accessible name should match (SC 2.5.3).
- **Owner:** frontend-engineer. **Verify:** axe shows 0 serious/critical; re-test with a screen reader.

### A11Y-002: Enhanced preview image has no alt
- **Severity:** major. **WCAG:** 1.1.1 Non-text Content (A). axe `image-alt`, impact `critical`.
- **Mapping override:** downgraded from blocker because no task is blocked (upload, compare and export still work), but a non-sighted user gets no description of the result.
- **Steps:** same scan as A11Y-001; `img` is listed.
- **Expected:** `alt="Original upload"` / `alt="Enhanced 4x"` (from `accessibility-wcag` checklist).
- **Owner:** frontend-engineer.

### A11Y-003: Compare divider needs a non-drag pointer path
- **Severity:** major if missing. **WCAG:** 2.5.7 Dragging Movements (AA, new in 2.2). Keyboard support alone does not meet it.
- **Steps:** with a mouse only, without pressing and holding, try to change the divider position.
- **Expected:** a click/tap on the track moves the divider there (covered by `slider-keyboard.cjs`, "track click").
- **Owner:** ux-ui-designer writes it into the slider spec; frontend-engineer builds it.

### COMPAT-001: Firefox and WebKit not covered
- **Severity:** minor (process gap, not a product bug).
- **Browser:** Firefox latest, Safari >= 16.4 (WebKit).
- **Steps:** `node slider-keyboard.cjs` prints `SKIPPED firefox` and `SKIPPED webkit` (executables missing).
- **Expected:** CI installs all three Playwright browsers; one real Safari/iOS pass per release, logged in `docs/qa/compat.md`.
- **Owner:** devops-release-engineer (CI browsers), qa-test-engineer (projects in `playwright.config`).

### Not checked by automation (manual still required)
Visible focus contrast (2.4.7 / 1.4.11), focus not hidden behind sticky bars (2.4.11), reduced motion,
live-region wording for progress (start / done / error / cancelled, not every percent), and screen reader
passes (NVDA + Firefox, VoiceOver + Safari).

## Verified
This file is a report template, not code, so there is nothing to run. Its findings (A11Y-001, A11Y-002, A11Y-003 track click, COMPAT-001 SKIPPED browsers) are copied from the real outputs recorded under "## Verified" in `axe-scan-fixture.md` and `slider-keyboard.md`. Both scripts were re-run on 2026-12-04 and gave the same output.
