# Accessibility checklist: WCAG 2.2 AA (SR-070)

Owner: accessibility-compat-tester (Sam). Scope: `index.html`, `how-it-works.html`, `resources.html` (docs/plan.md section 5).
Reference notes: `knowledge/accessibility-compat-tester/docs/` (APG slider, axe tags, aria-live, SC 2.5.7, SC 2.5.8).
Results and findings go to `docs/qa/a11y.md` (not this file). Gate: zero `serious`/`critical` axe violations; every item below is Pass or has a finding with an owner.

Legend: **Auto** = covered by `tests/a11y/axe.spec.ts` (axe) or `tests/a11y/keyboard.spec.ts`; **Manual** = a person must check (axe cannot).

## A. All three pages (shared header, plan 5.3)
| # | Check | WCAG SC | How | Pages |
|---|---|---|---|---|
| A1 | `<html lang="en">`, unique descriptive `<title>` per page | 3.1.1 (A), 2.4.2 (A) | Auto (axe `html-has-lang`, `document-title`) | all |
| A2 | One `<h1>`; headings in order, no skipped levels | 1.3.1 (A), 2.4.6 (AA) | Auto (axe `page-has-heading-one`, `heading-order` is best-practice) + Manual | all |
| A3 | Landmarks: `<header>`, `<nav aria-label="Main">`, one `<main>`, content inside landmarks | 1.3.1 (A) | Auto (axe `region`, `landmark-*` best-practice) + Manual | all |
| A4 | "Skip to main content" link as the first focusable element (header repeats on every page) | 2.4.1 (A) | Manual; raise as finding if missing | all |
| A5 | Current page link has `aria-current="page"` | 1.3.1 (A) | Manual | all |
| A6 | Link text is meaningful out of context ("How it works", not "here"); external links say they open elsewhere if they do | 2.4.4 (A) | Manual | resources |
| A7 | Privacy sentence in header is real text, not an image | 1.4.5 (AA) | Manual | all |
| A8 | Pages work at 320 CSS px width and 400 % zoom without two-way scrolling (the compare image area may scroll) | 1.4.10 Reflow (AA) | Manual | all |
| A9 | Text spacing override (line 1.5, paragraph 2, letter 0.12, word 0.16 em) loses no content | 1.4.12 (AA) | Manual (bookmarklet / devtools) | all |
| A10 | Text resizes to 200 % without loss | 1.4.4 (AA) | Manual | all |
| A11 | No content depends on orientation | 1.3.4 (AA) | Manual (rotate Pixel 7 emulation) | all |

## B. Perceivable: contrast, colour, motion
| # | Check | WCAG SC | How |
|---|---|---|---|
| B1 | Body and UI text contrast >= 4.5:1 (large text >= 3:1), light and dark scheme | 1.4.3 (AA) | Auto (axe `color-contrast`, light scheme only) + Manual (dark scheme via `colorScheme: 'dark'`; text over images) |
| B2 | UI component borders, slider thumb/track, focus ring, radio/checkbox marks >= 3:1 against neighbours | 1.4.11 (AA) | Manual |
| B3 | Errors and states are not colour only (icon or text such as "Error:" present) | 1.4.1 (A) | Manual |
| B4 | `prefers-color-scheme` honoured | 1.4.3 (AA) | Manual (emulate both) |
| B5 | `prefers-reduced-motion: reduce` disables transitions/animations (progress shimmer, divider easing) | 2.3.3 is AAA; project rule from `accessibility-wcag` skill | Manual (emulate `reducedMotion: 'reduce'`) |
| B6 | Nothing flashes more than 3 times per second | 2.3.1 (A) | Manual |

## C. Operable: keyboard, focus, targets (index.html)
| # | Check | WCAG SC | How |
|---|---|---|---|
| C1 | Every control reachable and operable by keyboard: nav links, Choose image, sample 1/2, Scale, Quality, Test mode, Enhance, Cancel, slider, Format, Download | 2.1.1 (A) | Auto (`keyboard.spec.ts`) |
| C2 | No keyboard trap (Tab and Shift+Tab leave every control, including the slider) | 2.1.2 (A) | Manual |
| C3 | Tab order matches visual and reading order | 2.4.3 (A), 1.3.2 (A) | Manual |
| C4 | Focus visible on every control; ring >= 2 CSS px and >= 3:1 | 2.4.7 (AA), 1.4.11 (AA), 2.4.13 is AAA | Auto (outline/shadow present) + Manual (contrast value) |
| C5 | Focused control is not hidden behind sticky header or overlays | 2.4.11 Focus Not Obscured (AA, new in 2.2) | Manual (Tab through at 320 px and 400 % zoom) |
| C6 | Drop zone has a real `<input type="file">` / button alternative with label "Choose image"; drag-and-drop is optional | 2.1.1 (A), 2.5.7 (AA) | Auto (axe `label`) + Manual |
| C7 | Radio groups use arrow keys inside the group, one tab stop each | 2.1.1 (A) | Auto (partly) + Manual |
| C8 | Slider `role="slider"`, name "Comparison divider", `aria-valuemin=0`, `aria-valuemax=100`, `aria-valuenow`, `tabindex=0` | 4.1.2 (A) | Auto (`keyboard.spec.ts`) |
| C9 | Slider keys: Left/Right (+/-5), Home, End change `aria-valuenow`; value clamped 0..100 | 2.1.1 (A), APG slider | Auto (`keyboard.spec.ts`) |
| C10 | Slider has `aria-valuetext` such as "60% original, 40% enhanced" (APG: bare number is unclear) | 4.1.2 (A) | Manual; request from FE if missing |
| C11 | Divider moves with a single click/tap on the track, no drag needed | 2.5.7 Dragging Movements (AA, new in 2.2) | Auto (`keyboard.spec.ts` track click) |
| C12 | Any zoom-to-100 % pan also has a non-drag method (buttons or keyboard) | 2.5.7 (AA) | Manual (only if the feature exists) |
| C13 | Targets >= 24x24 CSS px (or 24 px spacing circle): nav links excluded when inline; buttons, radios, checkbox, slider thumb, Download | 2.5.8 Target Size Minimum (AA, new in 2.2) | Manual: `locator.boundingBox()` or devtools; aim for 44x44 on mobile |
| C14 | Label in name: visible text is contained in the accessible name (Enhance, Cancel, Download, Format) | 2.5.3 (A) | Auto (locators use visible names) |
| C15 | No change of context on focus or on selecting a radio/option (no auto-submit) | 3.2.1 (A), 3.2.2 (A) | Manual |
| C16 | Pointer actions can be cancelled (no down-event-only activation) | 2.5.2 (A) | Manual |

## D. Understandable and robust: names, status, errors
| # | Check | WCAG SC | How |
|---|---|---|---|
| D1 | Every form control has a programmatic label; radio groups are named "Scale" and "Quality" (fieldset/legend or `role=radiogroup`) | 1.3.1 (A), 3.3.2 (A), 4.1.2 (A) | Auto (axe `label`, `aria-input-field-name`) + Manual |
| D2 | `#sr-status` exists in the initial HTML, `role="status"`, `aria-live="polite"`, empty at load | 4.1.3 Status Messages (AA) | Auto (`keyboard.spec.ts`) |
| D3 | Status wording: model downloading, enhancing started, done (result size and scale), cancelled. Not every percent | 4.1.3 (AA) | Manual (read `#sr-status` text per state; confirm speech in NVDA/VoiceOver) |
| D4 | `<progress>` has an accessible name containing "progress"; its value is not duplicated into the live region | 4.1.2 (A), 1.3.1 (A) | Auto (axe `progressbar-name`) + Manual |
| D5 | `#sr-error` is `role="alert"`, present in the DOM before an error, message states the problem and the fix in text (SVG renamed `evil.png`, zero-byte, too large) | 3.3.1 (A), 3.3.3 (AA), 4.1.3 (AA) | Auto (`keyboard.spec.ts` role) + Manual (wording) |
| D6 | Error moves focus only to the error heading; Choose image is adjacent: one Shift+Tab from the error reaches it, and Tab goes on to "Try sample 1" (accepted order, A11Y-105b) | 3.3.1 (A), 2.4.3 (A) | Manual |
| D7 | Original and enhanced images have meaningful `alt` ("Original upload", "Enhanced 2x"); decorative images `alt=""` | 1.1.1 (A) | Auto (axe `image-alt`) + Manual (wording) |
| D8 | Honesty warning (`honesty-warning`, longest side < 64 px) is static text near the result, reachable in reading order, not colour only | 1.3.1 (A), 1.4.1 (A) | Manual (generated 48x40 PNG) |
| D9 | Metrics table (`metrics-table`): `<th scope>` headers, caption or accessible name, "dB" units in text | 1.3.1 (A) | Auto (axe `th-has-data-cells`, `scope-attr-valid`) + Manual |
| D10 | Format `<select>` is native, named "Format", options PNG/JPEG/WebP | 4.1.2 (A) | Auto (axe) |
| D11 | Timing results readable as text ("Model load: 31 ms") | 1.3.1 (A) | Manual |
| D12 | ARIA is valid: roles, required attributes, no `aria-hidden` on focusable elements, unique IDs | 4.1.2 (A) | Auto (axe `aria-*`, `duplicate-id-*`) |
| D13 | Consistent navigation and identification across the three pages | 3.2.3 (AA), 3.2.4 (AA) | Manual |
| D14 | Redundant entry: user is not asked to re-enter anything already given | 3.3.7 (A, new in 2.2) | Manual (no multi-step forms expected) |
| D15 | No cognitive-test authentication | 3.3.8 (AA, new in 2.2) | N/A (no login); record as not applicable |
| D16 | Help (How it works, Resources) is in the same place on each page | 3.2.6 Consistent Help (A, new in 2.2) | Manual |

## E. Pages without the app (how-it-works, resources)
- Auto: axe scans (A, B1, D7, D12) in `axe.spec.ts`.
- Manual: Resources contains the GitHub repo link and the CourseLabs catalog link with distinct text (A6); images/figures have alt text and no text is baked into images (1.4.5).

## F. Assistive technology passes (per release, manual)
| Pair | What to do | Log in |
|---|---|---|
| Keyboard only (no mouse), Chromium | Upload via sample, enhance, compare, export; confirm C1-C5 | `docs/qa/a11y.md` |
| NVDA + Firefox (Windows) | Landmarks, labels, status announcements D3, error D5, slider value/valuetext | `docs/qa/a11y.md` |
| VoiceOver + Safari (macOS) | Same as above | `docs/qa/a11y.md` |
| VoiceOver iOS / TalkBack Android | Slider swipe up/down adjusts value (APG touch caveat). If it fails, propose "Show original / Show enhanced" toggle to ux-ui-designer | `docs/qa/a11y.md` |
| 200 % / 400 % zoom, 320 px, forced colours | A8-A10, B1-B2 | `docs/qa/a11y.md` |

Real-device and screen-reader passes cannot be done in CI; if not run, the report must say "not verified".

## G. Severity mapping for findings
- **blocker**: a user group cannot upload, enhance, compare or export (axe `critical` by default).
- **major**: possible with real difficulty, or a clear AA failure (axe `serious` by default).
- **minor**: friction or best practice (axe `moderate`/`minor`).
Each finding: ID, severity, WCAG SC or browser, steps, expected, owner (usually frontend-engineer or ux-ui-designer). Format: `knowledge/accessibility-compat-tester/examples/findings-report-example.md`.

## H. Known limits of the automated specs
- axe cannot judge alt-text meaning, live-region wording, focus-ring contrast, target size, or dark-scheme contrast; those stay Manual (items above).
- Specs use only plan 5.1 locators. Two assumptions beyond the plan are noted for FE/UX: `<nav aria-label="Main">` link "Enhance", and `#sr-status` must hold text once enhancement is done.
- Specs fail until P2 (app not built). Run: `npx playwright test tests/a11y --trace off`.
