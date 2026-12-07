# Wireframes and screen states: SuperResolution v0.1

Owner: ux-ui-designer (Lena) · Backlog: SR-040 · Date: 2026-12-04 (rev. 2026-12-07, P4 review; P4 fix round row 15)
Implementer: frontend-engineer · Reviewers: accessibility-compat-tester, QA
Strings: every string is in `docs/design/copy.md`. Locators: `docs/plan.md` §5.1. Adapted from `knowledge/ux-ui-designer/examples/enhance-flow-screen-states.md`.

## 0. v0.1 scope (differences from the example)
- Scales **2× / 3× / 4×** only. Quality **Fast / Balanced** only (Fast = esrgan-slim, Balanced = esrgan-medium).
- **No** Blurry mode, **no** Mode control, **no** Best quality, **no** 8×. A static scope note says blurry photos are upscaled, not deblurred.
- A **samples row** with two buttons (`sample-1`, `sample-2`).
- **Normal-mode comparison** is Before = bicubic, After = AI, both at output size (PL-07).
- **Test mode** checkbox and a results table (bicubic row first).
- **Model load** and **Enhance** shown as separate values; "(cached)" on later runs.
- Limits: 20 MB, 25 MP, PNG/JPEG/WebP/GIF.
- Export: PNG / JPEG / WebP in a Format select.

One page, mobile first. Below 960 px everything stacks in the order shown in section 1. At 960 px and wider, the controls column (360 px) sits left of the image column (flexible, max 720 px); header stays full width.

## 1. Mobile wireframe (360 px), state S0 (empty)
```
+----------------------------------------+
| SuperResolution                        |  <- brand link
| Enhance | How it works | Resources     |  <- nav aria-label "Main"; current = aria-current
| Your image never leaves your device.   |
| Enhancement runs in this browser.      |
+----------------------------------------+
| Enhance an image            (h1)       |
| Make a small or pixelated image larger.|
| +------------------------------------+ |
| |  Drop an image here                | |
| |  [ Choose image ]                  | |
| |  or paste with Ctrl+V / Cmd+V      | |
| |  PNG, JPEG, WebP or GIF, up to     | |
| |  20 MB and 25 megapixels           | |
| +------------------------------------+ |
| <div id="sr-error"> (empty, alert)     |  <- directly after the drop zone
| No image handy? Try a sample           |
| [ Try sample 1: Chelsea ]              |
| [ Try sample 2: Coffee ]               |
|                                        |
| Scale     (o)2x ( )3x ( )4x            |  <- enabled
| Quality   (o)Fast ( )Balanced          |  <- enabled
| [ ] Test mode: compare with a known    |  <- enabled
|     original                           |
| [        Enhance (disabled)         ]  |
| Blurry photos are upscaled, not        |
| deblurred. Version 0.1 makes images    |
| larger and sharper-looking. It does    |
| not remove blur.                       |
+----------------------------------------+
| (result area: empty, aria-busy=false)  |
+----------------------------------------+
| <p id="sr-status"> (empty, visually    |
|   hidden live region)                  |
+----------------------------------------+
```
Initial HTML contains `#sr-status` (`role="status" aria-live="polite" aria-atomic="true"`) and `#sr-error` (`role="alert"`), both empty, so screen readers register them before content arrives. The error slot sits **directly after the drop zone block** (decision 2026-12-07, A11Y-105), in DOM order and visual order, and stays in the initial HTML. It is next to the control that caused the error and stays visible without scrolling at 320 px. The status line is visually hidden.

### Desktop (>= 960 px)
```
+----------------------------------------------------------------------+
| SuperResolution   Enhance | How it works | Resources                 |
| Your image never leaves your device. Enhancement runs in this browser.|
+--------------------------+-------------------------------------------+
| h1, drop zone, errors,   |  Result area:                             |
| samples, Scale, Quality, |   compare stage (slider)                  |
| Test mode, Enhance/     |   view toggles, result size, timings      |
| Cancel, scope note       |   honesty warning, Test results, Export   |
+--------------------------+-------------------------------------------+
```

## 2. Shared header (plan §5.3)
Markup exactly as plan §5.3. Rules:
- The current page's link has `aria-current="page"` and a 3 px underline plus bold weight (not colour alone).
- Links are at least 44 px tall (padding), spaced 8 px apart, wrap to a second line on narrow screens rather than scroll.
- Skip link "Skip to main content" is the first focusable element (visually hidden until focused). Target is `<main id="main">`.
- The privacy line is plain text in the header, never a dismissible banner, on all three pages.

## 3. States S0 to S9 (v0.1)

| # | State | What the user sees | Copy source | Focus / announce |
|---|---|---|---|---|
| S0 | Empty | Drop zone, samples row, Scale, Quality and Test mode all **enabled** (decision 2026-12-07: keyboard users must reach them, and choices made first are kept); only Enhance is disabled, with the visible hint "Choose an image or a sample first." | copy §3, §4 | Tab order: skip link, nav, Choose image, sample-1, sample-2, Scale, Quality, Test mode (Enhance is skipped while disabled; `#sr-error` is empty and not focusable). Agreed with accessibility-compat-tester (Sam) |
| S1 | Drag over, valid | Zone border 3 px `--focus`, tinted background, heading becomes "Drop to load image" | copy §3 | none (visual only) |
| S1b | Drag over, not an image | Zone border `--danger` plus warning icon plus text "Only PNG, JPEG, WebP or GIF images" | copy §3 | none |
| S2 | Rejected | Zone back to S0; error card in `#sr-error` (test id `upload-error`) | copy §6.1 | `#sr-error` sits directly after the drop zone and keeps `role="alert"` (double-speech check deferred, A11Y-104). Focus moves to the error heading (`tabindex="-1"`); Choose image is the stop just before `#sr-error`, so one Shift+Tab reaches it and Tab goes to "Try sample 1" (then the other samples) |
| S3 | Loaded | Thumbnail (alt "Original upload"), "{name}, {w} × {h} px", "Replace image"; controls enabled; no scale is disabled; an input above the model's `maxInputEdge` is reduced at Enhance time and the result area says so (copy §4 "Image reduced") | copy §3, §4 | `#sr-status`: "Image loaded, {w} by {h} pixels."; focus stays where the user acted (Enhance is next in Tab order after controls) |
| S3w | Loaded, longest side < 64 px | S3 plus the honesty warning card (`honesty-warning`) above Enhance; Enhance has `aria-describedby` pointing at it | copy §4 | Static text, not live; read when focus reaches Enhance |
| S4 | Model downloading (first run) | Indeterminate `<progress>` (no `value`) named "Model download progress", label text, Cancel | copy §5 | `#sr-status`: "Downloading model." once |
| S5 | Enhancing | `<progress max=100 value=n>` named "Enhancement progress" with "n%" text, Cancel, result area `aria-busy="true"`; Enhance disabled | copy §5 | `#sr-status`: "Enhancing {scale}× with {quality}." once, not each %; focus stays on Cancel |
| S6 | Cancelled | Progress hidden, settings and image kept, Enhance enabled again | copy §5 | Status message; focus returns to Enhance |
| S7 | Error | Error card in `#sr-error` with message and actions (Try again, Try a smaller scale) | copy §6.2, §6.3 | Alert; focus moves to error heading |
| S8 | Done | Compare stage, view toggles, result size, timings, honesty warning (if triggered), Export panel | copy §5, §7 | `#sr-status`: "Done. {W} by {H} pixels in {totalS} seconds."; focus moves to the "Result" heading (`tabindex="-1"`). Zoom behaviour: section 5.1 |
| S9 | Done, Test mode | S8 plus Test results table | copy §8 | Status: "Done. Test results are ready." |

Small-input handling note: the honesty warning uses `needsHonestyWarning(img)` only (longest side < 64 px). The example's "scale >= 4x" trigger is dropped for v0.1 (user decision of 2026-12-04, plan PL-06 and the 64 px rule). Result area always carries the scope note and timings; the warning is conditional.

### Per-screen wireframes

#### S3w Loaded, small input (360 px)
```
| +------------------------------------+ |
| | [thumb 48x48] Coffee.png, 40 x 30 px| |
| | [ Replace image ]                  | |
| +------------------------------------+ |
| Scale   (o)2x ( )3x ( )4x              |
| Quality (o)Fast ( )Balanced            |
| [ ] Test mode: compare with a known    |
|     original                           |
| +-[!]-Note------------------------+   |  <- honesty-warning (icon + "Note:" text)
| | Note: Enhanced images can look   |   |
| | sharper than the original without|   |
| | being more accurate. The AI      |   |
| | predicts missing detail and can  |   |
| | add letters, numbers or facial   |   |
| | features that were never there.  |   |
| | Don't use an enhanced image as   |   |
| | evidence. Turn on Test mode to   |   |
| | see how close the AI gets to a   |   |
| | known original.                  |   |
| +----------------------------------+   |
| [            Enhance               ]   |
```
Warning colours: `--warn-text #5c3d00` on `--warn-bg #fff4d6` (9.03:1), border `--warn-border #8a6100` (4.9:1 on `#fff4d6`, over the 3:1 UI minimum), icon plus the word "Note" so colour is never the only cue.

#### S4 / S5 Progress (360 px)
```
| [ Enhance (disabled) ]                 |
| Downloading Fast model (1.3 MB, first  |
| time only)                             |
| [=========.........]  (indeterminate)  |  <- "Model download progress"
| [ Cancel ]                             |

| Enhancing 4x, Fast . 42%               |
| [=========.........]                   |  <- "Enhancement progress", value 42
| This can take a while on this device.  |
| You can cancel at any time.            |
| [ Cancel ]                             |
```
The progress element is a real `<progress>` with a visible text label (`aria-labelledby`). The "big job" line shows when the input has more than 100 000 pixels. Cancel is 44 px tall.

#### S7 Error (360 px)
```
| +-[x]-----------------------------+    |  <- role=alert, border + icon + bold heading
| | **Enhancement failed.**          |   |
| | Something went wrong while       |   |
| | enlarging your image. Your image |   |
| | is unchanged. Try again, or      |   |
| | choose a smaller scale or Fast   |   |
| | quality.                         |   |
| | [ Try again ] [ Try a smaller    |   |
| |   scale ]                        |   |
| +----------------------------------+   |
```
`--danger-text #8a1c1c` on `--danger-bg #fdecec` (8.12:1). "Try a smaller scale" sets Scale one step down (4× to 3× to 2×) and does not auto-run; it is hidden when Scale is already 2×.

#### S8 Done (360 px)
```
| Result                      (h2)       |
| +------------------------------------+ |
| | Before: bicubic | After: AI, 4x    | |  <- captions aria-hidden
| |    before    |<>|    after         | |  <- stage, divider 50%
| +------------------------------------+ |
| View: [Wipe][Before][After][Side by side] [Zoom 100%]
| 160 x 120 px                           |  <- result-size
| Model load: 2.4 s                      |  <- time-load
|   Downloaded 1.3 MB.                   |
| Enhance: 6.1 s                         |  <- time-enhance
| (honesty warning, only if < 64 px)     |
| ---- Export ----                       |
| Format [ PNG v ]                       |
| Export quality 90  [----o---]  (JPEG/WebP only)
| File name: Coffee_enhanced_4x.png      |
| [          Download          ]         |
| Saved directly from your browser.      |
| Nothing is uploaded.                   |
+----------------------------------------+
```
Zoom on (S8 variant, 360 px): the stage is wider than the column and scrolls inside its own region.
```
| View: [Wipe][Before][After][Side by side] [Zoom 100% (pressed)]
| +--region "Enlarged image, scrollable"--+ |  <- tabindex=0, focus ring
| |  part of the 100% image ...  <>|...   | |  <- grip <> is its own drag target
| +--------------------------------------+ |
```

Second run, same model: "Model load: 0 ms (cached)" with detail line "Loaded from cache." Switching to a different quality or scale loads another model: it shows a real time and "Downloaded X MB." again if not cached.
Timings render as a `<dl>` so screen readers keep pairs together; the visible text is exactly `Model load: {value}` and `Enhance: {value}` inside the `time-load` and `time-enhance` elements. Never show a combined total without the split. Values come from `loadMs`, `cached`, `enhanceMs` of the pipeline; `formatMs` formats them (under 1000 ms: "840 ms", else "2.4 s").

#### S9 Test mode table (360 px, table scrolls horizontally inside its own container with `tabindex="0"` and a label)
```
| Test results                (h3)       |
| PSNR and SSIM compare each result with |
| your original. Higher is closer.       |
| +--------+----------+--------+-------+ |
| |Method  |PSNR (dB) |SSIM    |Enhance| |
| |        |          |        | time  | |
| +--------+----------+--------+-------+ |
| |Bicubic |28.10 dB  |0.8421  |n/a    | | <- tr[data-method="bicubic"] first
| |AI: Fast|29.37 dB  |0.8802  |1.2 s  | | <- tr[data-method="model"]
| |x4      |          |        |       | |
| +--------+----------+--------+-------+ |
| Higher PSNR means closer to the        |
| original pixels. Looking sharper is not|
| the same as being closer.              |
| Measured on a 256 x 192 px crop of your|
| image, shrunk 4x and enlarged again.   |
| [ Save results as CSV ]                |
```
Numbers are layout placeholders, not measurements. If MSE is 0 the PSNR cell reads "identical (no error)" (never "inf" or 361.20; the CSV keeps the numeric value). In Test mode the compare stage shows Truth vs AI vs Bicubic: the View toggles gain a fifth option "Original" (the cropped truth). Normal mode has no such option.

### Image reduced line (S8, any mode)
When the input was reduced to fit the model, a `help`-style line sits directly under the result size: "Your image was reduced from 3000 × 2000 to 1024 × 683 px first. This model accepts up to 1024 px on the longest side. The result is 2× the reduced size." The same text is appended once to the "Enhancing" status announcement.

## 4. Components and accessible names (full list)
Plan §5.1 names are unchanged. The full list of named elements, including additions:

| Component | Role / element | Accessible name | Notes |
|---|---|---|---|
| Skip link | `a` | Skip to main content | addition |
| Drop zone | `div` containing the input and label | (group, `aria-labelledby` the heading "Drop an image here") | the zone is not the only way in |
| File input | `input[type=file]`, `accept="image/png,image/jpeg,image/webp,image/gif"` | Choose image | label is visible and the control; `getByLabel('Choose image')` |
| Samples | `button` x2, `data-testid=sample-1/2` | "Try sample 1: {title}", "Try sample 2: {title}" | in a `div role="group"` labelled "Samples" |
| Replace | `button` | Replace image | addition; opens the file picker |
| Scale | `fieldset` with `legend` | Scale | radios 2×, 3×, 4× |
| Quality | `fieldset` with `legend` | Quality | radios Fast, Balanced |
| Test mode | `input[type=checkbox]` | Test mode: compare with a known original | helper text via `aria-describedby` |
| Enhance | `button` | Enhance | primary |
| Cancel | `button` | Cancel | shown only during S4/S5 |
| Progress | `progress` | Enhancement progress / Model download progress | |
| Compare slider | `div role="slider" tabindex="0"` | Comparison divider | see section 5 |
| View toggles | `button aria-pressed` x4 in `role="group"` labelled "View" | Wipe, Before, After, Side by side | addition |
| Zoom | `button aria-pressed` | Zoom 100% | addition. When on, the scrollable stage gets `tabindex="0"`, `role="region"`, accessible name "Enlarged image, scrollable" so keyboard users can scroll it |
| Result size | `p data-testid=result-size` | n/a | "W × H px" |
| Timings | `dl`, `dd data-testid=time-load / time-enhance` | n/a | |
| Metrics table | `table data-testid=metrics-table` with `caption` | Test results | rows `data-method` |
| Format | `select` | Format | PNG, JPEG, WebP |
| Export quality | `input type=range` | Export quality | JPEG/WebP only; visible value |
| Download | `button` | Download | exact name; no other button contains "Download" |
| Nav links | `a` | Enhance, How it works, Resources | in `nav aria-label="Main"` |

### Help disclosure "What do these mean?"
Must show a visible open/closed marker (a triangle or +/- icon) and a 44 px tall summary; the default browser marker is lost if `summary` is `display:flex`.

### Progress panel
The `<progress>` keeps its `aria-label` ("Model download progress" or "Enhancement progress", which the tests use); the visible line next to it shows the live status text.

## 5. Compare slider (v0.1 delta from `knowledge/ux-ui-designer/examples/compare-slider-spec.md`)
- Left of the divider shows **Before = bicubic**, right shows **After = AI**, both at output size, drawn with the same smoothing so only the method differs. Value = % of width showing Before.
- Handle: `role="slider"`, `aria-valuemin=0`, `aria-valuemax=100`, `aria-valuenow`, `aria-valuetext="{n}% Before (bicubic), {100-n}% After (AI)"`, **`aria-label="Comparison divider"`** (the plan's name wins over the older example name).
- Keyboard: Left/Down -5, Right/Up +5, PageDown/PageUp -/+25, **Home = 0 (all After)**, **End = 100 (all Before)**; `preventDefault` so the page does not scroll. Clamp to 0-100.
- Pointer/touch, **Zoom off**: pointer down anywhere on the stage moves the divider, `setPointerCapture`; stage `touch-action: pan-y`, grip `touch-action: none`; grip hit area 44 x 44 px. Zoom on: section 5.1.
- Focus ring: two tones (2 px white + 2 px `#111`) so it shows on any photo.
- No motion beyond dragging; respect `prefers-reduced-motion` (no grip animation).
- "Side by side" stacks vertically below 640 px, side by side from 640 px; the slider is removed from the tab order in Before/After/Side by side views.

### 5.1 Zoom 100% (decision 2026-12-07, A11Y-102 / U-04)
| | Zoom off (unchanged) | Zoom on |
|---|---|---|
| Mouse | Press and drag anywhere on the stage moves the divider | The divider moves only when the drag starts on the divider grip. Mouse drag-to-pan is **planned v0.2** (not implemented in v0.1); mouse users pan with the scrollbar, wheel or Shift+wheel |
| Touch | Vertical swipe scrolls the page, horizontal drag moves the divider (`touch-action: pan-y`) | One-finger drag pans the stage (`.stage.zoom` uses `touch-action: auto`); the grip keeps `touch-action: none` and moves the divider |
| Keyboard | Slider keys on the divider (section 5) | Tab reaches two stops: the scroll region, then the divider. Region focused: arrows and PageUp/PageDown scroll it (browser default). Home/End do not pan horizontally (they scroll vertically, if at all), so use the arrows. Divider focused: slider keys as in section 5 |
| Scroll region | none | `.stage-scroll` gets `tabindex="0"`, `role="region"`, `aria-label="Enlarged image, scrollable"`; all three removed when Zoom turns off |
| Focus ring | n/a | Same two-tone ring as the divider on the region |
Toggling Zoom keeps focus on the Zoom button. The divider keeps its value while panning. Real-phone check of touch panning is still open.

## 6. Interaction details
| Interaction | Behaviour |
|---|---|
| Paste | `paste` listener on `document`; first image file in `clipboardData.files`; Ctrl/Cmd+V works anywhere except in a text field. Pasted text is ignored silently. |
| Drop | Accept the first file only; extra files ignored without an error. Non-image drag shows S1b. |
| Samples | Click loads `public/samples/*` through the same validation path as an upload, then S3 (or S3w for under 64 px). |
| Change image after a result | New image resets the result area to S3; previous object URLs are revoked. |
| Change Scale/Quality after a result | Result stays visible, labelled with the settings that produced it; Enhance is ready for a new run. |
| Enhance while busy | Disabled; no queued jobs. |
| Cancel | Aborts the worker job, shows S6 and keeps image and settings. |
| Zoom on | Pan by scrollbar, wheel, touch or arrow keys when the region is focused (section 5.1); mouse drag-to-pan is planned v0.2; the divider moves only from its own grip or slider keys. |
| Test mode on | Helper text visible; Enhance runs `prepareTestCase` first; S9 on success. |
| Reload | Nothing is stored; no cookies, no storage of images. |

## 7. Responsive behaviour
| Width | Layout |
|---|---|
| < 640 px | Single column; Scale and Quality radios wrap; Enhance and Download full width; Side by side stacks |
| 640 to 959 px | Single column, content max 720 px, centred; Side by side is horizontal |
| >= 960 px | Two columns (360 px controls, flexible image column) |

## 8. Visual tokens
| Token | Value | Contrast |
|---|---|---|
| `--text` | #1a1d23 | 16.88:1 on #fff |
| `--muted` | #4a5160 | 7.96:1 on #fff |
| `--focus` / primary | #1d4ed8 | 6.7:1 on #fff; white text on it 6.7:1 |
| `--border` | #8a93a3 | 3.1:1 on #fff (UI component minimum 3:1) |
| `--danger-text` on `--danger-bg` | #8a1c1c on #fdecec | 8.12:1 |
| `--warn-text` on `--warn-bg` | #5c3d00 on #fff4d6 | 9.03:1 |
| `--warn-border` | #8a6100 | 4.9:1 on #fff4d6 |
Ratios for the first six rows were computed with the WCAG relative-luminance formula in the knowledge example (2026-12-04); `--warn-border` is my estimate from the same formula and should be re-checked by accessibility-compat-tester. Dark mode: honour `prefers-color-scheme: dark` with the same roles; the tester must re-check every pair.

Spacing: 4 px base, steps 4/8/12/16/24/32. Control height 44 px minimum; radio and checkbox hit areas 44 px (the whole label is clickable). Focus ring: 3 px `--focus` outline with 2 px offset, never removed. Body text 16 px / 1.5; no text below 14 px.

## 9. Accessibility notes (WCAG 2.2 AA)
- Every control is reachable by keyboard in visual order; focus is never lost when a panel is replaced (rules in the table in section 3).
- Target size 44 px (exceeds 2.5.8 minimum of 24 px).
- Status and errors are text, never colour alone; progress announcements happen on start, finish and error only.
- Images have meaningful `alt`: "Original upload", "Original enlarged {scale}× with bicubic", "Enhanced {scale}× with {qualityLabel}".
- The scope note and the honesty warning are visible text, not tooltips.
- Hand to accessibility-compat-tester for review (SR-040 reviewer).

## 10. Open items for other experts
- research-analyst: sample titles for `{sample1Title}` and `{sample2Title}` (`docs/assets-sources.md`).
- cv-ml-engineer / browser-performance-engineer: `maxInputEdge` per model (drives the "scale disabled" message), and the model download sizes shown in S4.
- frontend-engineer: the "big job" threshold (100 000 pixels) is a design default, tune with measured times.
