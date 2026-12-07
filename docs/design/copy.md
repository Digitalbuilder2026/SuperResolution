# Copy deck: SuperResolution v0.1

Owner: ux-ui-designer (Lena) · Backlog: SR-040 · Date: 2026-12-04 (rev. 2026-12-07, P4 review) · Status: ready for frontend-engineer, QA and accessibility review
Companion: `docs/design/wireframes.md` (layout and states). Plan reference: `docs/plan.md` §4.4, §4.7, §5.1, §5.3.

## Rules
- Plain words, statements, no exclamation marks. Sentence case. The key point comes first.
- Limits (plan PL-06): **20 MB** file size, **25 MP** (25 million pixels) decoded. Accepted types: PNG, JPEG, WebP, GIF. SVG is never accepted.
- `{name}` style variables are filled by code. Numbers use `formatMs`, `formatBytes`, `formatPsnr`, `formatSsim` from the plan.
- The times sign is the multiplication sign "×" (U+00D7) everywhere, including the radio names the tests use.
- Errors say what happened and what to do next. Errors go to `#sr-error` (`role="alert"`). Progress and result announcements go to `#sr-status`.

## 1. Accessible names and locators (plan §5.1): all unchanged

| Element | Visible text / accessible name | Locator (plan §5.1) |
|---|---|---|
| File input | **Choose image** (a visible button-styled `<label>` for the `input[type=file]`; the input's label text is exactly "Choose image") | `getByLabel('Choose image')` |
| Sample button 1 | **Try sample 1: {sample1Title}** | `getByTestId('sample-1')` |
| Sample button 2 | **Try sample 2: {sample2Title}** | `getByTestId('sample-2')` |
| Scale group | legend **Scale** | radio group, name "Scale" |
| Scale radios | **2×**, **3×**, **4×** | `getByRole('radio', { name: '4×' })` |
| Quality group | legend **Quality** | radio group, name "Quality" |
| Quality radios | **Fast**, **Balanced** | `getByRole('radio', { name: 'Fast' })` |
| Test mode | **Test mode: compare with a known original** | `getByRole('checkbox', { name: /Test mode/ })` |
| Enhance | **Enhance** | `getByRole('button', { name: 'Enhance' })` |
| Cancel | **Cancel** | `getByRole('button', { name: 'Cancel' })` |
| Progress | `<progress>` named **Enhancement progress** (the model download uses the same element, label text changes, name still contains "progress": **Model download progress**) | `getByRole('progressbar', { name: /progress/i })` |
| Status line | no visible text of its own; screen-reader announcements in section 5 | `#sr-status` |
| Error slot | text in section 6; also carries `data-testid="upload-error"` for upload errors | `#sr-error`, `getByTestId('upload-error')` |
| Honesty warning | text in section 4 | `getByTestId('honesty-warning')` |
| Model load time | **Model load: {formatMs}** or **Model load: {formatMs} (cached)** | `getByTestId('time-load')` |
| Enhance time | **Enhance: {formatMs}** | `getByTestId('time-enhance')` |
| Compare slider | accessible name **Comparison divider** | `getByRole('slider', { name: 'Comparison divider' })` |
| Result size | **{W} × {H} px** | `getByTestId('result-size')` |
| Metrics table | caption in section 8 | `getByTestId('metrics-table')`, `tr[data-method="bicubic"]`, `tr[data-method="model"]` |
| Format select | label **Format**; options **PNG**, **JPEG**, **WebP** | `getByRole('combobox', { name: 'Format' })` |
| Download | **Download** (visible text and name exactly "Download"; the format is shown in the file name preview, not in the button) | `getByRole('button', { name: 'Download' })` |
| Nav links | **Enhance**, **How it works**, **Resources** | `getByRole('link', { name: 'How it works' })`, `getByRole('link', { name: 'Resources' })` |

Changes to plan §5.1 names: **none**. Additions (not in §5.1, safe to ignore for existing tests): "Replace image" button, "Export quality" slider, "Show Before / After / Side by side" toggles, "Zoom" toggle, `#sr-status` strings. See wireframes section 4 for the full list of names.

## 2. Page chrome

| Place | Text |
|---|---|
| Page title (`<title>`) | SuperResolution: enhance images in your browser |
| Brand link | SuperResolution |
| Nav (aria-label "Main") | Enhance · How it works · Resources (current page has `aria-current="page"`) |
| Privacy line (header, every page, never dismissible) | Your image never leaves your device. Enhancement runs in this browser. |
| Page heading (h1, index) | Enhance an image |
| Intro under h1 | Make a small or pixelated image larger. Everything happens in this browser. |
| Scope note (static, under the controls, always visible) | Blurry photos are upscaled, not deblurred. Version 0.1 makes images larger and sharper-looking. It does not remove blur. |
| Footer line | Version 0.1 · Models run locally and are served from this site. |

## 3. Upload area

| State | Text |
|---|---|
| Drop zone heading | Drop an image here |
| Button | Choose image |
| Paste hint | or paste with Ctrl+V / Cmd+V |
| Limits line | PNG, JPEG, WebP or GIF, up to 20 MB and 25 megapixels |
| Samples row label | No image handy? Try a sample |
| Sample button text | Try sample 1: Chelsea · Try sample 2: Coffee (as built; titles from `docs/assets-sources.md`) |
| Sample button hint (visually hidden, `aria-describedby`) | Loads a small example image from this site. |
| Drag over, valid | Drop to load image |
| Drag over, not an image | Only PNG, JPEG, WebP or GIF images |
| Loaded summary | {name}, {w} × {h} px |
| Replace button | Replace image |
| Status after load | Image loaded, {w} by {h} pixels. |
| Status after sample load | Sample loaded, {w} by {h} pixels. |
| Thumbnail alt | Original upload |

## 4. Controls, help text and warnings

| Element | Text |
|---|---|
| Scale legend | Scale |
| Scale help | How many times larger the result is. |
| Scale radio disabled reason | **Removed (rev. 2026-12-07).** No scale is ever disabled: oversized inputs are reduced instead (see "Image reduced" below). |
| Quality legend | Quality |
| Fast (radio label) | Fast |
| Fast help | Fast: quicker, a smaller model. |
| Balanced (radio label) | Balanced |
| Balanced help | Balanced: slower, a larger model, usually cleaner edges. |
| Test mode label | Test mode: compare with a known original |
| Test mode help | Use a sharp image. We shrink it by the chosen scale, enlarge it again with bicubic and with AI, and measure how close each gets to your original. Large images are cropped to the centre (at most 256 px). |
| Enhance button | Enhance |
| Enhance button, disabled hint (visible, hidden once an image is loaded) | Choose an image or a sample first. |
| Image reduced to fit the model (approved 2026-12-07; shown as a visible line under the result size and appended once to the "Enhancing" status) | Your image was reduced from {w} × {h} to {w2} × {h2} px first. This model accepts up to {edge} px on the longest side. The result is {scale}× the reduced size. |
| Cancel button | Cancel |

### Honesty warning (`data-testid="honesty-warning"`)
**Trigger:** shown if and only if `needsHonestyWarning(image)` is true, that is, the **longest side is under 64 px**. Shown from the moment the image is loaded (state S3w) and again, unchanged and not dismissible, beside the result (S8). Wording from `knowledge/technical-writer/examples/in-app-honesty-warning-and-help.md`.

> **Note:** Enhanced images can look sharper than the original without being more accurate. The AI predicts missing detail and can add letters, numbers or facial features that were never there. Don't use an enhanced image as evidence.

Extra line for this warning only, after the paragraph: "Turn on Test mode to see how close the AI gets to a known original."

### Help text (collapsed "What do these mean?" list near the timings and table)
- Bicubic: Blends the existing pixels. It looks softer but adds nothing new.
- Test mode: Measures how close each result is to a sharp original you provide. Higher PSNR means closer.
- Model load: Time to download and prepare the AI model. The first run is the slowest.
- Enhance: Time to process your image after the model is ready.
- Pixel art: For sprites and icons, plain enlargement can keep hard edges better than AI.
- Transparent images (approved 2026-12-07): The edges of transparent areas can show a faint dark outline after enhancing.

## 5. Progress, status line and results

### Status line (`#sr-status`, polite, set once per event, never per percent)
| Event | Text |
|---|---|
| Image loaded | Image loaded, {w} by {h} pixels. |
| Model loading starts (first run) | Downloading model. |
| Enhancement starts | Enhancing {scale}× with {quality}. |
| Done | Done. {W} by {H} pixels in {totalS} seconds. |
| Done, Test mode | Done. Test results are ready. |
| Cancelled | Enhancement cancelled. Your image and settings are kept. |
| Export started | Download started: {fileName} |
| Export fell back to PNG | This browser can't save {format}. Saved as PNG instead. |

### Progress area
| State | Text |
|---|---|
| Model download (indeterminate bar, label "Model download progress") | Downloading {modelName} model ({sizeMB}, first time only) |
| Model ready, not first time | Loading model from cache |
| Enhancing (bar named "Enhancement progress", plus text) | Enhancing {scale}×, {quality} · {n}% |
| Big job (shown when expected time is long) | This can take a while on this device. You can cancel at any time. |
| Cancelled | Enhancement cancelled. Your image and settings are kept. |

### Result area (S8)
| Element | Text |
|---|---|
| Result heading (h2, receives focus) | Result |
| Compare slider accessible name | Comparison divider |
| Slider `aria-valuetext` | {n}% Before (bicubic), {100-n}% After (AI) |
| Before caption (visible, `aria-hidden`) | Before: bicubic |
| After caption (visible, `aria-hidden`) | After: AI, {scale}× |
| Before image alt | Original enlarged {scale}× with bicubic |
| After image alt | Enhanced {scale}× with {qualityLabel} |
| View toggle group label | View |
| View toggles | Wipe · Before · After · Side by side |
| Zoom toggle | Zoom 100% |
| Zoom scroll region name (`aria-label`, only while Zoom is on; decision 2026-12-07) | Enlarged image, scrollable |
| Result size | {W} × {H} px |
| Model load time | Model load: 2.4 s · Model load: 31 ms · Model load: 0 ms (cached) |
| Enhance time | Enhance: 6.1 s |
| Result size line label (visually hidden) | Result size |
| Known original crop alt (Test mode, approved 2026-12-07) | Known original: centre crop of your image, {w} × {h} px |
| Model load detail (second line, not part of the test id text) | Downloaded {formatBytes}. · Loaded from cache. |

## 6. Errors

All errors render in `#sr-error` (`role="alert"`) as: a short heading (bold) + one explanation sentence + actions. The upload errors also carry `data-testid="upload-error"`. Focus moves to the error heading. The drop zone returns to its empty state and **Choose image** keeps working. Heading format: the strings below are the heading, and the second line is the explanation.

**Technical details line (approved 2026-12-07):** worker errors (6.2) add a third, smaller line: `Technical details: {code}: {message}` (for example `Technical details: enhance-failed: WebGL context lost`). If the error has no code: `Technical details: {message}`. Text only, via `textContent`. It is there so users can paste it into a bug report; the heading and explanation stay the plain-words part. Muted text on the error background must keep 4.5:1.

### 6.1 Upload: every `RejectReason` (plan §4.7)
| `RejectReason` | Heading | Explanation and next step |
|---|---|---|
| `empty` | This file is empty. | The file has no data. Choose another image. |
| `too-large` | This image is too large. | The limit is 20 MB and this file is {sizeMB}. Choose a smaller file, or shrink it first. |
| `svg` | SVG files aren't supported. | SVG images can contain code, so this app never opens them. Choose a PNG, JPEG, WebP or GIF image. |
| `unsupported-type` | This file can't be opened. | It isn't a PNG, JPEG, WebP or GIF image. Choose one of those formats. |
| `too-many-pixels` | This image has too many pixels. | The limit is 25 megapixels and this image has {mp} megapixels. Choose a smaller image, or reduce its dimensions first. |
| `decode-failed` | This image can't be read. | The file may be damaged or incomplete. Try another copy of the image. |

`unsupported-type` is also used when a drag carries a non-file or a non-image item.

### 6.2 Enhancement: every `WorkerErrorCode` (plan §4.4)
Heading is always followed by the actions listed. "Try again" repeats the same job. "Try a smaller scale" sets the scale one step down (4× to 3× to 2×) and is hidden at 2×.

| `WorkerErrorCode` | Heading | Explanation | Actions |
|---|---|---|---|
| `load-failed` | The AI model didn't load. | The model files could not be read from this site. Check your connection and try again. | Try again |
| `enhance-failed` | Enhancement failed. | Something went wrong while enlarging your image. Your image is unchanged. Try again, or choose a smaller scale or Fast quality. | Try again, Try a smaller scale |
| `out-of-memory` | This device ran out of memory. | The image is too big for this scale on this device. Choose a smaller scale, use Fast quality, or use a smaller image. | Try a smaller scale |
| `bad-request` | The request was not valid. | This is a problem in the app, not in your image. Reload the page and try again. | Try again |

### 6.3 Input too large for the model: removed (rev. 2026-12-07)
Not shown. The app reduces an oversized input to the model's `maxInputEdge` before sending it and says so with the "Image reduced" line (section 4) instead of refusing. The old heading "This image is too large for {scale}×." must not appear.

### 6.4 Other
| Case | Text |
|---|---|
| Export encoding failed | Download failed. Try another format, such as PNG. |
| Test mode image too small to shrink by the chosen scale | Test mode needs a larger image. Choose an image at least {min} px on its shorter side, or a smaller scale. |
| Worker could not start (no worker support) | This browser can't run the enhancer. Try a current version of Chrome, Edge, Firefox or Safari. |

## 7. Export panel

| Element | Text |
|---|---|
| Panel heading (h3) | Export |
| Format label (select) | Format |
| Options | PNG · JPEG · WebP |
| Option help under select | PNG keeps every pixel. JPEG and WebP make smaller files and lose a little detail. |
| Quality slider label (shown for JPEG and WebP only) | Export quality |
| Quality slider value | {n} (50 to 100, default 90) |
| File name preview | File name: {name}_enhanced_{scale}x.{ext} |
| Download button | Download |
| Under the button | Saved directly from your browser. Nothing is uploaded. |
| WebP not supported fallback | This browser can't save WebP. Saved as PNG instead. |

## 8. Test mode results

| Element | Text |
|---|---|
| Section heading (h3) | Test results |
| Table caption (visible) | PSNR and SSIM compare each result with your original. Higher is closer. |
| Column headers | Method · PSNR (dB) · SSIM · Enhance time |
| Bicubic row (first, `data-method="bicubic"`) | Bicubic · {formatPsnr} · {formatSsim} · n/a (or {formatMs}) |
| Model row (`data-method="model"`) | AI: {qualityLabel} ×{scale} · {formatPsnr} · {formatSsim} · {formatMs} |
| PSNR when MSE is 0 | identical (no error) |
| Note under table | Higher PSNR means closer to the original pixels. Looking sharper is not the same as being closer. |
| Basis line | Measured on a {w} × {h} px crop of your image, shrunk {scale}× and enlarged again. |
| Results file button (must not contain the word "Download", so `getByRole('button', { name: 'Download' })` stays unique) | Save results as CSV |

PSNR cell text is exactly what `formatPsnr` returns: `31.42 dB`, or `identical (no error)` when MSE is 0. SSIM is `formatSsim` (4 decimals).

## 9. Wording that must not appear
"Blurry mode", "Best", "8×", "Upload" as a verb for the file (nothing is uploaded; use "Choose" or "load"), "server", "cloud", "guaranteed", "recover", "restore the original", "forensic".
