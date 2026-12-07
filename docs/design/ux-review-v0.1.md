# UX review v0.1 (P4): Tomás's UI against the design

Reviewer: Lena (ux-ui-designer) · Date: 2026-12-07 · Build: main at a66ff96, preview at http://127.0.0.1:4173
For: frontend-engineer. Specs reviewed: `docs/design/wireframes.md`, `docs/design/copy.md` (both updated today).
Method: Playwright (chromium, deviceScaleFactor 1) at 1280 and 375 px, driving the real build. Screenshots are in the scratchpad (not committed): empty, rejected, sample loaded, small-image warning, enhancing, result, zoom, Test mode, cancelled, and 375 px empty, result and rejected.
Not covered: dark mode, drag-over states (S1/S1b), worker-error cards (S7) and the big-job line were not triggered; Sam should cover dark mode.

## Verdict
The UI matches the design closely: layout, copy, privacy line, honesty warning, test ids, error focus, cancel focus, Result heading focus and the Test mode table are right. Two issues need fixing before release (U-01, U-02); the rest are polish.

## Decisions on your six questions
1. Image reduced: **approved with new wording**: "Your image was reduced from {w} × {h} to {w2} × {h2} px first. This model accepts up to {edge} px on the longest side. The result is {scale}× the reduced size." It now says what the user gets. Show it as a visible line under the result size and once in the status text (copy §4).
2. Details line: **approved, reworded**: `Technical details: {code}: {message}` (no code: `Technical details: {message}`). Copy §6.
3. Transparent images: **approved, reworded**: "Transparent images: The edges of transparent areas can show a faint dark outline after enhancing." (plain words, no "fringes"; sentence-case after the colon like its siblings). Copy §4 help list.
4. Test mode original alt: **reworded**: `Known original: centre crop of your image, {w} × {h} px`. The old text read like a note to ourselves.
5. Scale, Quality, Test mode enabled in S0: **approved**. Wireframe S0 and its Tab order updated.
6. Copy §6.3 never shown: **agreed, removed**. The scale-disabled message in copy §4 is removed for the same reason.
Also: sample order in the wireframe now matches the build (1 Chelsea, 2 Coffee).

## Findings
| ID | Severity | Screen | Where | Finding | Fix |
|---|---|---|---|---|---|
| U-01 | High | S5 enhancing | `src/main.ts:268` (`setBusy(true)`, which disables Enhance at `:136`) | Pressing Enhance disables the button while it has focus, so focus falls to `<body>` (checked: `activeElement` is BODY). A keyboard user loses their place, and the wireframe says focus goes to Cancel. | After `setBusy(true)` call `el.cancel.focus()`. Cancel is un-hidden in the same call. |
| U-02 | High | S8 result, PNG | `src/styles/base.css:177` (`.field { display:flex }`) vs `index.html:157` (`data-quality-field hidden`) | The Export quality slider is visible with PNG selected (see 1280 px result screenshot), so it looks like it does something. The author rule beats the `hidden` attribute. | Add `.field[hidden] { display: none; }`. |
| U-03 | Medium | S8 result | `index.html:134`, `base.css:175` | "What do these mean?" has no marker, so it reads as plain text, not a control. `display:flex` on `summary` removes the triangle. | Keep the flex and add a visible marker, e.g. `summary::before { content:'▸ '; }` and `details[open] summary::before { content:'▾ '; }` (decorative; or an SVG with `aria-hidden`). |
| U-04 | Medium | S8 zoom | `index.html:108` (`.stage-scroll`), `src/ui/result.ts:114-118` | With Zoom 100% on, the stage scrolls (larger than the column) but the scroll region is not keyboard focusable. Keyboard users cannot pan; axe flags `scrollable-region-focusable`. | In the zoom handler set on `.stage-scroll`: `tabindex="0"`, `role="region"`, `aria-label="Enlarged image, scrollable"` when on, and remove them when off. |
| U-05 | Low | S4/S5 | `index.html:81`, `src/main.ts:274,290` | Progress is named with `aria-label` while the visible `#progress-label` ("Enhancing 2×, Fast · n%") says something different. Not a WCAG failure and the e2e names depend on `aria-label`. | No change. Wireframe section 3 now says the name and visible label may differ; `aria-label` stays. |
| U-06 | Low | S8 | `base.css:133` | The focus ring on "Result" spans the whole column width (heavy box). | `.result h2 { width: fit-content; }`. |
| U-07 | Low | S0 | `index.html:77`, `base.css:114` | Hint "Choose an image or a sample first." is attached to disabled Enhance; good. Once a file is rejected it stays; fine. No change needed, noted as verified. | none |
| U-08 | Low | Error card | `src/main.ts:95-100`, `base.css:122` | `.help` muted text on the error background was not measured. | Sam to confirm 4.5:1 for `--muted` on `--danger-bg`, light and dark. |
| U-09 | Info | 375 px | whole page | No horizontal overflow (375/375). Controls stack, Enhance and Download full width, toolbar wraps to three rows, table scrolls in its own region. The result sits below the fold on a phone, but focus moves to the Result heading so it scrolls into view. | none |

## Verified as designed
Empty state (enabled controls, disabled Enhance with hint), rejection card (focus on heading, `upload-error`), honesty warning on a 48 × 40 image (above Enhance), Fast model download label with size, Cancel returns focus to Enhance with the status text, result heading focus and "Done. 256 by 170 pixels in 11.9 seconds.", timings split with "(cached)" on the second run, Test mode table (bicubic row first, AI row, basis line, CSV button, "Original" toggle), 375 px layout.
Observation for the writer, not a bug: in the Test mode sample run bicubic scored higher than AI (32.02 dB vs 31.42 dB). The table copy already says looking sharper is not the same as being closer; keep it.
