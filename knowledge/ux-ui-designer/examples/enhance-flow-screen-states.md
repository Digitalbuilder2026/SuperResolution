# Screen-state spec: upload -> configure -> enhance -> compare -> export
Status: example of a finished flow spec · Owner: ux-ui-designer · Implementers: frontend-engineer (UI), cv-ml-engineer (metrics, timing values)

One screen, mobile first. Panels stack vertically below 960 px; at >= 960 px the controls column (360 px) sits left of the image column.

## Persistent elements (every state)
- Header privacy line, always visible, never in a dismissible banner: **"Your image never leaves your device. Enhancement runs in this browser."**
- Status line `<p id="sr-status" role="status" aria-live="polite" aria-atomic="true">` in the initial HTML, empty.
- Error slot `<div id="sr-error" role="alert">` in the initial HTML, empty.

## Mobile wireframe (360 px)
```
+--------------------------------------+
| SuperResolution                      |
| Your image never leaves your device. |
+--------------------------------------+
| +----------------------------------+ |
| |  Drop an image here              | |
| |  [ Choose image ]                | |
| |  or paste with Ctrl+V / Cmd+V    | |
| |  PNG, JPG or WebP, up to 10 MB   | |
| +----------------------------------+ |
| Mode     ( Pixelated )( Blurry )     |
| Scale    ( 2x )( 3x )( 4x )( 8x )    |
| Quality  ( Fast )( Balanced )( Best )|
| [ Test mode: compare with bicubic ]  |
| [        Enhance        ]            |
+--------------------------------------+
| (result / compare / export area)     |
+--------------------------------------+
```

## States
Limits (10 MB, accepted types, max pixels per scale) are placeholders owned by browser-performance-engineer; copy uses variables.

| # | State | What the user sees | Copy | Focus / announce |
|---|---|---|---|---|
| S0 | Empty | Drop zone, controls disabled, Enhance disabled | "Drop an image here" · "Choose image" · "or paste with Ctrl+V / Cmd+V" · "PNG, JPG or WebP, up to {maxMB} MB" | Tab order: Choose image -> (disabled controls skipped) |
| S1 | Drag over (valid) | Zone border 2 px `--focus`, tinted | "Drop to load image" | - |
| S1b | Drag over (invalid) | Zone border `--danger` + icon | "Only PNG, JPG or WebP images" | - |
| S2 | Rejected | Zone returns to S0, message under it | Type: "That file is a {type}. Choose a PNG, JPG or WebP image." Size: "That image is {size} MB. The limit is {maxMB} MB." | text in `#sr-error` (alert); focus stays on Choose image |
| S3 | Loaded | Thumbnail + "{name}, {w} x {h} px" + "Replace image"; controls enabled; scales that exceed limits disabled with reason | Disabled option tooltip/inline: "8x would be {W} x {H} px, above this device's limit" | status: "Image loaded, {w} by {h} pixels" |
| S3w | Loaded, small input (honesty warning, see below) | Warning card above Enhance | see Honesty warning | static text, linked from Enhance via `aria-describedby` |
| S4 | Model downloading (first run) | `<progress>` without `value` (indeterminate), Cancel | Label: "Downloading {modelName} model ({sizeMB} MB, first time only)" | status: "Downloading model" (once) |
| S5 | Enhancing | `<progress max=100 value=n>` + "n%" text, Cancel, result area `aria-busy="true"` | Label: "Enhancing {scale}x, {quality}" · sub-text for big jobs: "About {estimate} s on this device" | status: "Enhancing started" (once, not each %) |
| S6 | Cancelled | Progress hidden, previous settings kept | "Enhancement cancelled. Your image and settings are kept." | status message; focus returns to Enhance |
| S7 | Error | Error card with two actions | "Enhancement failed: {reason}." Actions: "Try again", "Try a smaller scale" (sets scale one step down) | alert; focus moves to the error heading |
| S8 | Done | Compare slider, timing line, honesty note, export panel | see below | status: "Done. {W} by {H} pixels in {totalS} seconds"; focus moves to the result heading |
| S9 | Done, Test mode | S8 plus metrics table | see Test mode | same as S8 plus "PSNR results ready" |

## Timing copy (Option A: model load vs enhance shown separately)
Shown in S8 directly under the compare view, as a definition list so screen readers keep pairs together:
```
Model load   2.4 s  (downloaded 2.7 MB)        <- first run
Model load   0.3 s  (cached)                   <- later runs
Enhance      6.1 s  (512 x 384 -> 2048 x 1536, Balanced)
```
Rules: one decimal; "cached" vs "downloaded {MB}" comes from the pipeline, not guessed by UI; never sum them into one number without also showing the split. cv-ml-engineer supplies `loadMs`, `enhanceMs`, `fromCache`, `bytes`.

## Honesty warning (Option A)
Source of the lesson: course lab, pages 7-10. On letters 4 px tall enlarged 4x, the learned model (EDSR in the lab) scored 14.40 dB PSNR against the truth, bicubic 16.08 dB: the sharper-looking result was further from the truth, and several letters it drew were not the real letters. The lab's own rule for reporting: enhancement "makes a picture look sharper; it adds no information; below a few pixels it draws letters that were never there."

Our app runs ESRGAN, not EDSR; the copy states the general principle and makes no ESRGAN-specific accuracy claim.

**Always shown in S8** (short, under the timing line):
> AI enhancement invents plausible detail. It looks sharper, but it does not recover information that was not in your image. Do not rely on it to read text, numbers, number plates or faces.

**Elevated card in S3w and S8** when the input is small (proposed trigger: shortest side < {minSidePx} px, default 128, or scale >= 4x; threshold to be confirmed by cv-ml-engineer and project-lead):
> **Small image: detail will be guessed.** At this size, letters, digits and faces are only a few pixels across. The AI will draw sharp shapes that may be wrong. Use the result to view, not as evidence. Turn on Test mode to see how close the AI and a plain bicubic enlargement get to a known original.

Design rules: warning colours `--warn-text #5c3d00` on `--warn-bg #fff4d6` (9.03:1), with a text label "Note" and an icon, never colour alone; not dismissible in S8; Download button has `aria-describedby` pointing at the warning so it is read before export.

## Test mode (Option A: bicubic baseline + PSNR)
Toggle: "Test mode: compare with bicubic". Helper text: "Use a sharp image. We shrink it by {scale}x, enlarge it again with bicubic and with AI, and measure how close each gets to your original."

S9 result table:
| Method | PSNR vs original | Time |
|---|---|---|
| Bicubic | 27.3 dB | 0.04 s |
| AI (ESRGAN, Balanced) | 27.9 dB | 6.1 s |

Caption under table: "Higher PSNR means closer to the original pixels. Looking sharper is not the same as being closer." Numbers above are layout placeholders, not measurements. The compare slider in S9 gets a third view option "Bicubic".

## Export panel (S8)
- Format radio group: PNG (lossless, default) / JPG / WebP. Quality slider (native `<input type="range">` 50-100, default 90) shown only for JPG/WebP, with visible value "90".
- File name preview: "{name}-enhanced-{scale}x.{ext}".
- Button: "Download {ext}" (44 px tall, `--focus` fill, white text 6.7:1).
- Line under button: "Saved directly from your browser. Nothing is uploaded."

## Tokens used
| Token | Value | Contrast |
|---|---|---|
| `--text` | #1a1d23 | 16.88:1 on #fff |
| `--muted` | #4a5160 | 7.96:1 on #fff |
| `--focus` / primary | #1d4ed8 | 6.7:1 on #fff (white on it: 6.7:1) |
| `--border` | #8a93a3 | 3.1:1 on #fff |
| `--danger-text` on `--danger-bg` | #8a1c1c on #fdecec | 8.12:1 |
| `--warn-text` on `--warn-bg` | #5c3d00 on #fff4d6 | 9.03:1 |
Ratios computed with the WCAG relative-luminance formula on 2026-12-04.

## Checked against
- `../docs/mdn-file-drag-and-drop.md` (input-backed drop zone, dragenter/dragleave highlight, revoke object URLs; paste needs its own doc check)
- `../docs/mdn-progress-element.md` (indeterminate during download, labelled bar, `aria-busy` on result region)
- `../docs/mdn-aria-live-regions.md` (empty status region in initial markup, polite start/finish only, `role="alert"` for errors, `aria-atomic`)
- `../docs/wcag22-target-size-minimum.md` (44 px controls, no round 24 px icon buttons)
- `../docs/wcag22-focus-appearance.md` (focus ring style)
