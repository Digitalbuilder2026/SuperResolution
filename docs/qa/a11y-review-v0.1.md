# A11y review v0.1 (P4): WCAG 2.2 AA

- Reviewer: Sam (accessibility-compat-tester). Date: 2026-12-07. Build: `main` at a66ff96, preview at http://127.0.0.1:4173.
- Checklist: `docs/qa/a11y-checklist.md` (SR-070). Target: WCAG 2.2 AA.
- Tools: `@axe-core/playwright` 4.14.1 (tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa), Playwright 1.63.0, Chromium only (headless). Contrast computed by script from `src/styles/base.css` tokens (WCAG relative-luminance formula).
- NOT run: Firefox, WebKit, real devices, touch, screen readers (NVDA, VoiceOver, TalkBack), forced-colors. These stay open (see "Not verified").

## 1. Result in one paragraph
Zero axe violations (any impact, zero "incomplete") on all 18 state/scheme combinations. All dark-mode text and non-text pairs pass. Reflow at 320 px, text spacing, 200 % text and 200 %/400 % zoom pass with no horizontal page scroll or clipping. Targets are all at least 24x24 (nearly all 44 px). The earlier `--warn-border` flag is resolved. No blockers. The open items are keyboard and touch gaps that axe cannot see (2 major, 6 minor).

## 2. Findings

Severity: blocker = a user group cannot complete upload, enhance, compare or export; major = possible with real difficulty or a clear AA gap; minor = friction or best practice.

| ID | WCAG SC | Severity | File:line | Finding and fix | Owner |
|---|---|---|---|---|---|
| A11Y-101 | 2.4.1 Bypass Blocks (A) | major | `how-it-works.html:11-16`, `resources.html:11-16` | Only `index.html:11` has the "Skip to main content" link. On the two other pages the first Tab stop is the brand link (verified). Checklist A4 requires it on all pages. Fix: copy `<a class="skip-link" href="#main">Skip to main content</a>` as the first child of `<body>`; the `<main id="main">` target already exists. Also add `tabindex="-1"` to `<main>` on all three pages so the jump moves focus in Safari/older WebKit (nice to have). | frontend-engineer |
| A11Y-102 | 2.1.1 Keyboard (A), 2.5.7 (AA) | major | `src/styles/base.css:134-135`, `index.html:108-109` | Zoom 100 % pan is not keyboard operable: `.stage-scroll` (`overflow:auto`) has no `tabindex`, and Chrome does not make a scroller focusable when it contains a focusable child (the slider). Verified by Shift+Tab walk: no stop on the scroller. Only reproducible with an output wider than the column (the 256 px sample fits, so my run could not scroll; code-based finding). Also `touch-action: pan-y` on `.stage` (line 135) blocks horizontal touch panning in all views, and in Wipe view a touch drag on the stage moves the divider instead of panning (`result.ts:88-94`). Fix: give `.stage-scroll` `tabindex="0" role="region" aria-label="Image, scrollable"` while zoom is on (as already done for `.table-scroll`), set `touch-action: auto` on `.stage.zoom` (keep `pan-y` only for non-zoom), and in zoom mode make `pointerdown` move the divider only when the target is `.divider`. Verify on a real phone. | frontend-engineer (spec: ux-ui-designer if the Wipe-vs-pan trade-off needs a decision) |
| A11Y-103 | 2.4.3 Focus Order (A) | minor | `src/main.ts:152-158` (`setBusy`), `src/main.ts:268` | Pressing Enter on Enhance disables it; focus drops to `body` (verified). Chrome keeps the sequential start point so one Tab reaches Cancel (verified, 1 press), but wireframe S5 says "focus stays on Cancel" and Firefox/Safari were not tested. Fix: in `runEnhance` after `setBusy(true)` call `el.cancel.focus()`. Cancel and Done already restore focus correctly (verified: Cancel -> Enhance, Done -> "Result" heading). | frontend-engineer |
| A11Y-104 | 4.1.3 Status Messages (AA), 3.3.1 (A) | minor | `src/main.ts:122-123`, `index.html:85` | Upload errors are announced twice: `#sr-error` is `role="alert"` (content inserted) and focus also moves to `.error-heading`. Pick one: keep the alert and drop `heading.focus()` for upload errors, or keep the focus and set the container to `role="group"` without alert. Recommendation: keep focus (it gives Try again / smaller scale a reachable start) and remove `role="alert"` only if SR testing confirms double speech; until NVDA/VoiceOver is run, mark as to verify. | frontend-engineer, then re-test |
| A11Y-105 | 2.4.3 Focus Order (A), 3.3.1 (A) | minor | `index.html:85` | `#sr-error` sits after Enhance, far from the Choose image control. After an upload error, Tab from the error heading leaves the page (verified: next stop is `body`), and Choose image is 6 Shift+Tab stops back. Checklist D6 / wireframe S2 say Choose image should be next. On 320 px the card also appears below the fold, away from the drop zone. Fix: move `<div id="sr-error" role="alert">` directly after the `#dropzone` block (DOM and visual order). Keep it in the initial HTML (D5). | frontend-engineer (placement: ux-ui-designer) |
| A11Y-106 | 1.4.11 Non-text Contrast (AA) | minor | `src/styles/base.css:18` (`--border` light), used at 92, 100, 134, 186 | Light `--border #8a93a3` is 3.10:1 on white but 2.86:1 on `--surface #f4f6fa` and 2.64:1 on `--tint #e6edff` (dropzone dashed border, thumbnail, stage border, table cell borders, unpressed toggle on tint). Text and the Choose image button carry the meaning, so impact is low. Fix: `--border: #6f7888` gives 4.45 on bg, 4.11 on surface, 3.80 on tint. Dark `--border` already passes (5.04 / 4.51 / 3.76). | frontend-engineer |
| A11Y-107 | 4.1.3 Status Messages (AA) | minor | `src/main.ts:57-59` | `setStatus` writes the same string twice in a row (for example Cancel, Cancel again, or two identical sample loads): the text does not change, so the second message is not announced. Fix: clear the node and set the text on the next frame (`el.status.textContent=''; requestAnimationFrame(() => el.status.textContent = text)`), keeping a single element. | frontend-engineer |
| A11Y-108 | 2.4.7 Focus Visible (AA) | minor | `src/styles/base.css:134, 157, 163` | The slider focus ring (2 px white + black shadow) is on a 44 px wide, full-height box inside `overflow:auto`; at value 0 or 100 half the ring, and always the top and bottom edges, are clipped. At 50 % it is clearly visible (screenshot checked). Still meets 2.4.7 because one side shows. Fix (optional): draw the ring on `.grip` (`.divider:focus-visible .grip { outline:... }`) so it is never clipped. | frontend-engineer |
| A11Y-109 | 1.4.10 Reflow (AA), 1.3.1 | minor | `src/styles/base.css:149-155` | At 320 px with Zoom 100 % on, the "Before: bicubic" and "After: AI, 2x" captions overlap each other and the grip in the narrow stage (screenshot of Test mode at 320 px). No content is lost (the same info is in the canvas labels and toggles), but it looks broken. Fix: hide captions when the stage is narrower than about 20 rem, or stack them. | frontend-engineer / ux-ui-designer |

No finding is raised for: `<canvas role="img">` names (meaningful: "Original enlarged 2x with bicubic", "Enhanced 2x with Fast"), slider ARIA, honesty warning, metrics table, export controls, or progress naming; all passed review (see section 3).

## 3. Verified results

### 3.1 axe, all states, light and dark (`tests/a11y/axe-states.spec.ts`, 8 tests, all pass)
| State | Light | Dark |
|---|---|---|
| index: empty | 0 violations, 0 incomplete | 0 / 0 |
| index: image loaded (sample) | 0 / 0 | 0 / 0 |
| index: loaded with honesty warning (48x40 PNG) | 0 / 0 | 0 / 0 |
| index: error (SVG renamed .png rejected) | 0 / 0 | 0 / 0 |
| index: result shown (Fast 2x, slider, toolbar, export) | 0 / 0 | 0 / 0 |
| index: result with JPEG selected (export quality range) | 0 / 0 | 0 / 0 |
| index: Test mode table shown | 0 / 0 | 0 / 0 |
| how-it-works.html | 0 / 0 | 0 / 0 |
| resources.html | 0 / 0 | 0 / 0 |

Mutation check: forcing `--muted` to the light value in dark mode produced `color-contrast` serious on 11 nodes, so the dark scans can fail. Note axe cannot judge the canvas content, focus order, skip link, target size or live-region wording; those are in the manual sections.

### 3.2 Contrast, computed from `base.css`
Light (all pass except A11Y-106): text 16.88, muted on bg 7.96 and on surface 7.36, accent link 6.70, primary button text 6.70, danger text 8.12, warn text 9.03, text on tint 14.41; focus ring on bg/surface/tint/danger/warn 5.72 to 6.70.
`--warn-border` re-check: **resolved.** `#8a6100` is 5.06:1 on `--warn-bg` and 5.54:1 on the page (needs 3:1). Light `--border` fails on surface/tint (A11Y-106).

Dark (Tomás's tokens), all pass:
| Pair | Ratio | Need |
|---|---|---|
| text #eef0f4 on bg #12151b / surface #1b2029 | 16.02 / 14.32 | 4.5 |
| muted #b9c0cd on bg / surface / tint | 10.00 / 8.94 / 7.46 | 4.5 |
| accent (links, secondary button) #8fb0ff on bg / surface | 8.55 / 7.64 | 4.5 |
| on-accent #0b1020 on accent (primary button) | 8.86 | 4.5 |
| danger text #ffc9c9 on danger-bg #3a1717 | 10.99 | 4.5 |
| warn text #ffe3a3 on warn-bg #3a2c08 | 10.86 | 4.5 |
| text on tint #1f2c52 (pressed toggle) | 11.95 | 4.5 |
| border #7d8798 on bg / surface / tint | 5.04 / 4.51 / 3.76 | 3 |
| focus ring #8fb0ff on bg / surface / tint / danger-bg / warn-bg | 8.55 / 7.64 / 6.38 / 7.47 / 6.36 | 3 |
| warn border #d9a533 on warn-bg / bg | 6.08 / 8.17 | 3 |
| danger border on danger-bg / bg | 10.99 / 12.58 | 3 |
| accent border on tint (pressed toggle) | 6.38 | 3 |
Captions (white on #111, fixed in both schemes): 18.88. Disabled button text is exempt (1.4.3).

### 3.3 Keyboard (Chromium, no mouse)
- Tab order (empty): skip link, brand, Enhance, How it works, Resources, Choose image (file input; ring is drawn on the label by `base.css:88`, checked by CSS only), sample 1, sample 2, Scale (one stop), Quality (one stop), Test mode. Enhance disabled and skipped. Order matches visual order. No trap (Tab wraps to browser UI/body).
- After a sample loads: Replace image appears before the samples; focus stays on the clicked sample (good, matches S3).
- Result: Tab order is slider, Wipe, Before, After, Side by side, (Original in Test mode), Zoom, What do these mean, Format, Export quality (JPEG/WebP only), Download. Logical.
- Focus ring: 3 px `--focus`, offset 2 px (>= 2 px, >= 3:1) on every control; slider 2 px white + black shadow.
- Skip link (index): first Tab stop, visible at top-left, Enter jumps to `#main`, next Tab lands on Choose image. Missing on the other two pages (A11Y-101).
- Slider: Left/Down -5, Right/Up +5, PageUp/PageDown +/-25, Home 0, End 100, clamped; `aria-valuetext` "55% Before (bicubic), 45% After (AI)" updates each key; `aria-orientation=horizontal`; a single click on the track at 80 % sets 80 (SC 2.5.7 passes for the divider; keyboard alone would not).
- Focus management: Enhance -> (focus lost, A11Y-103) -> Done: focus on the "Result" heading, outline visible. Cancel: focus returns to Enhance, status "Enhancement cancelled. Your image and settings are kept." Upload error: focus on the error heading (outline visible), alert text present (A11Y-104, 105).

### 3.4 Live regions (`#sr-status` polite/atomic, `#sr-error` alert)
Sequence recorded with a MutationObserver for one Fast 2x run: "Sample loaded, 128 by 85 pixels." -> "Downloading model." (once) -> "Enhancing 2x with Fast." (once, at 5.3 s) -> "Done. 256 by 170 pixels in 13.4 seconds." Cancelled run: Downloading -> Cancelled. Percentages never go to the live region (only `<progress>` and its label change); progress is named "Model download progress" then "Enhancement progress". That is 3 messages per run: **not too chatty**; I agree with the design. Only watch-point: "Done" and the focus move to the "Result" heading happen at the same moment, so a screen reader may say both; acceptable, confirm with NVDA/VoiceOver. Issues: A11Y-104, A11Y-107.

### 3.5 Reflow, spacing, zoom, targets (light and dark layout identical)
Measured on the Test mode result (widest content), viewports 1280, 640x450 (200 % zoom), 360, 320x256 (400 % zoom):
- No horizontal page scroll at any width (`scrollWidth == clientWidth`); the metrics table scrolls inside its own focusable region (`tabindex=0`, labelled).
- Text spacing override (line-height 1.5, letter 0.12 em, word 0.16 em, paragraph 2 em): no overflow, no clipped box at any width. Root font 200 % at 1280: no overflow, no clipping.
- Target size (2.5.8): every `a, button, input, select, summary, slider` is at least 24x24 except the visually hidden file input (the visible label "Choose image" is the target, 44 px high). Radios and checkbox 24x24 with 44 px label rows; buttons, toggles, selects, summary 44 px; slider 44 px wide.
- Focus not obscured (2.4.11): header is not sticky, no fixed overlays; skip link only appears on focus. Pass.
- Reduced motion: global `prefers-reduced-motion` rule at `base.css:189`; the app has no animations. Pass (CSS review).
- Colour not the only cue: error and warning cards have heading text ("Error" wording via heading sentence, "Note:" strong); pressed toggles are also bold. Pass.

### 3.6 Tomás's decision: Scale, Quality and Test mode enabled in the empty state
**I agree** (this overrides wireframe S0 and I recommend updating `docs/design/wireframes.md` section 3 row S0 and the Tab order cell). Reasons: disabled controls are removed from the Tab order and many screen readers skip them, so a keyboard or screen reader user cannot discover the options (or read the help text) before choosing an image; a disabled-only form gives no reason or hint beyond colour (SC 3.3.2, 1.3.1 are easier when the controls and their legends are present); the choices do not depend on the image (they are only validated at Enhance time); and Enhance itself stays disabled with an `aria-describedby` hint "Choose an image or a sample first." (`index.html:77`). Note the checkbox and radios are reached in 3 Tab stops, which is fine. Caveat: the Enhance hint is hidden once an image loads (`main.ts:137`), which is correct. Owner for the doc update: ux-ui-designer.

## 4. Not verified (stays open)
- Firefox, WebKit/Safari, real Android/iOS: not run (no browsers beyond Chromium; no `playwright install` by instruction). A11Y-103 focus behaviour and A11Y-102 touch panning in particular need a real device.
- Screen readers: NVDA + Firefox, VoiceOver + Safari/iOS, TalkBack not run. The APG touch caveat for custom sliders is open; if swipe up/down fails on iOS, raise the "Show original / Show enhanced" fallback (Before/After toggles already exist, which helps).
- Forced-colors mode, 400 % browser zoom in a real browser (I used a 320 px viewport), and Zoom 100 % with an output wider than the column.
- `knowledge/` note check: no note looked wrong. The checklist item C8 says the slider name is "Comparison divider" while the skill text says "Before/after comparison"; the app uses "Comparison divider" and the specs match it. Suggest the orchestrator pick one wording (not a failure).

## 5. Files added by this review
- `tests/a11y/axe-states.spec.ts` (new, my file): axe in both schemes for empty, loaded, honesty, error, result, result with JPEG, Test mode, and the other two pages. Gate: zero serious/critical.
- `docs/qa/a11y-review-v0.1.md` (this file).

Re-test plan after fixes: re-run `npx playwright test tests/a11y --trace off`; add keyboard assertions for A11Y-101 and A11Y-103 when fixed; then NVDA/VoiceOver pass.

## 6. Re-test after the P4 fix round (2026-12-07, wave 2 row 18)

- Build: `main` at f685aa0 (code identical to f017aa1; later commits are docs/logs). Preview `dist/` at http://127.0.0.1:4173 (not rebuilt). I confirmed `dist/` contains the fixes (skip link in all three HTML files, `--border:#6f7888`, the zoom-region string).
- Tools: Playwright 1.63.0, `@axe-core/playwright` 4.14.1, Chromium only (headless), `--trace off`. Not run: Firefox, WebKit, real devices and touch, screen readers.
- `npx playwright test tests/a11y --trace off`: **28 passed** (2.0 min).

| ID | Result | Evidence |
|---|---|---|
| A11Y-101 skip link, `<main tabindex="-1">` | **fixed** | `keyboard.spec.ts` "A11Y-101": on `/index.html`, `/how-it-works.html`, `/resources.html` the first Tab focuses "Skip to main content" (visible in the viewport), Enter puts focus **on `<main id="main">`** (not just a scroll), and the next Tab is inside `<main>`. On index the next Tab after the skip link is Choose image. |
| A11Y-102 / U-04 zoom region | **fixed (Chromium, keyboard + mouse); real-phone touch still open** | Zoom off: `.stage-scroll` has no `tabindex`, `role` or `aria-label`; stage `touch-action: pan-y`. Zoom on: `tabindex=0`, `role=region`, `aria-label="Enlarged image, scrollable"`; stage `touch-action: auto`; divider keeps `none`. Both removed again when Zoom is switched off. Zoom keeps focus on the Zoom button. With a 3x result at 320 px (overflow 98 px), Tab from the Result heading reaches the region (focus ring present), ArrowRight/ArrowLeft pan it to the far edge and back, the next Tab is the divider, and arrows there move the divider (50 to 55) without scrolling. Panning leaves the divider at 50. Pointer: with zoom on, a press-drag on the stage away from the divider leaves the value unchanged and dragging the divider/grip moves it; with zoom off a click on the stage still moves the divider (unchanged). axe `scrollable-region-focusable` passes in this state (new axe test "result with Zoom 100% on", light and dark, 0 violations). Touch panning needs a real phone (touch not emulated). |
| A11Y-103 focus to Cancel | **fixed** | Enter on Enhance: `document.activeElement` is Cancel immediately, `:focus-visible` matches. Enter on Cancel: status says cancelled and focus returns to Enhance. Firefox/Safari not run. |
| A11Y-105 `#sr-error` after the drop zone | **fixed (position, focus); acceptance wording is wrong, see A11Y-105b** | `#sr-error` is `#dropzone.nextElementSibling`, keeps `role="alert"`, and is below the drop zone and above the samples visually. After a rejected upload (SVG renamed .png) focus is on `.error-heading`. |
| A11Y-106 `--border` contrast | **fixed** | Light `--border` is now `#6f7888`. New test computes `--border` against `--bg`, `--surface`, `--tint` from the live computed styles in light and dark: all at least 3:1 (expected 4.45 / 4.11 / 3.80 light, 5.04 / 4.51 / 3.76 dark; test passes). |
| A11Y-104 double announcement | **deferred, unchanged** | `main.ts` still has `role="alert"` on `#sr-error` and `heading.focus()`. Needs NVDA/VoiceOver. |
| A11Y-107 repeat status not announced | **deferred, unchanged** | `setStatus` is still a plain `textContent = text`. |
| A11Y-108 slider focus ring clipped | **deferred, unchanged** | `.divider:focus-visible` rule unchanged (44 px box inside `overflow:auto`). Still meets 2.4.7. |
| A11Y-109 captions overlap at 320 px | **deferred, unchanged** | Caption CSS unchanged, no narrow-width rule. |

### axe, light and dark, after the fixes
All `axe-states.spec.ts` states pass the serious/critical gate in both schemes: empty, loaded, honesty warning, error, result, result with JPEG, Test mode, how-it-works, resources, and the new **result with Zoom 100% on** (10 states x 2 schemes = 20 scans). No `exclude()` and no `disableRules()`. The per-scan annotations (lower impacts, `incomplete`) are attached to each test result in the Playwright run; I did not re-tabulate them here, so the section 3.1 "0 violations, 0 incomplete" figures are the last tabulated ones, not re-confirmed per node.

### New findings from the re-test
| ID | WCAG SC | Severity | Finding | Owner |
|---|---|---|---|---|
| A11Y-105b | 2.4.3 Focus Order (A) | minor | Decision 2026-12-07 (A11Y-105), wireframes S2 and checklist D6 say "the next Tab reaches Choose image". It cannot: the error is placed after the drop zone, so Choose image is the stop just **before** the error heading. Measured: from the error heading, **Shift+Tab** reaches Choose image (1 press); **Tab** reaches "Try sample 1" (1 press). Nothing is blocked (the control is adjacent and the order is logical), so I do not treat the fix as failed. Either reword the decision, S2 and D6 to "one Shift+Tab", or accept the order as is. `keyboard.spec.ts` asserts the real behaviour and says so in a comment. | project-lead / ux-ui-designer (wording) |
| A11Y-110 | spec mismatch, not a WCAG failure | minor | Wireframe section 5.1 says that with Zoom on a mouse drag on the stage **pans** it. Not implemented: a drag with the mouse leaves `scrollLeft` at 0 (the divider no longer moves, which is the part that matters). Mouse users can pan with the scrollbar, wheel or Shift+wheel, and browser scrolling is out of scope for 2.5.7, so there is no WCAG gap. Same table says Home/End scroll the region; for a region that overflows only sideways Chrome's Home/End scroll vertically, so use arrows (the test does). Fix the wording in section 5.1 and section 6 ("Pan by drag"), or add drag-to-pan (which would then need its own non-drag path, already met by scrollbar/keys). | ux-ui-designer |

### Test notes
- The new keyboard tests wait for Chrome's smooth keyboard scrolling to settle before reading `scrollLeft`; before that fix two of my own runs were flaky (test timing, not an app fault). Final state: the zoom keyboard test passed 5 of 5 consecutive runs, and the whole folder passed once end to end.
- I did not mutation-test the new assertions: `dist/` must not be rebuilt while others use it. Evidence that the tests can fail: the first run of the A11Y-105 assertion failed on the real behaviour (A11Y-105b) and the first run of the pointer test failed on an off-screen click until I fixed the test.
- Files: `tests/a11y/keyboard.spec.ts` (new tests appended), `tests/a11y/axe-states.spec.ts` (zoom-on state and `--border` contrast test).

— Sam (accessibility-compat-tester)
