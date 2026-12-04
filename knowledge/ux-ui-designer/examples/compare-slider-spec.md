# Component spec: CompareSlider (before/after)
Status: example of a finished component spec · Owner: ux-ui-designer · Implementer: frontend-engineer · Reviewer: accessibility-compat-tester

## Purpose
Let the user judge the enhancement by wiping a divider across one stage that shows the **original (left of divider)** and the **enhanced result (right of divider)** at the same displayed size. Both images are drawn at the output size, so the original is shown upscaled with nearest-neighbour (its real pixels, no smoothing).

## Anatomy
```
 Original                                   Enhanced 4x      <- visible captions (aria-hidden, duplicated in alt)
+--------------------------+--+-----------------------------+
|                          |  |                             |
|   original (clipped)     |<>|   enhanced                  |  <- stage: aspect ratio of output image
|                          |  |                             |
+--------------------------+--+-----------------------------+
                           ^ handle: 2 px line + 44x44 grip, role="slider"
[ Show original ] [ Show enhanced ] [ Side by side ] [ Zoom 100% ]   <- toggle group, 44 px tall
```

## Props
| Prop | Type | Default | Notes |
|---|---|---|---|
| `beforeSrc` | object URL | required | original upload |
| `afterSrc` | object URL | required | enhanced result |
| `afterLabel` | string | `"Enhanced {scale}x"` | also the after image's `alt` |
| `value` | number 0-100 | 50 | % of width showing the original |
| `view` | `"wipe" \| "before" \| "after" \| "side"` | `"wipe"` | toggle group drives it |
| `onChange` | (value) => void | | fires on every change |

## States
| State | Visual | Behaviour |
|---|---|---|
| Idle | divider at 50% | |
| Hover (pointer) | cursor `ew-resize` on handle | |
| Focus-visible | grip gets 2 px white ring + 2 px #111 outer ring | ring must contrast with any photo, so two tones |
| Dragging | grip slightly enlarged (no animation if `prefers-reduced-motion: reduce`) | pointer captured, page does not scroll horizontally |
| At min / max | divider at edge, grip stays fully visible (clamped inside stage by 22 px) | further keys do nothing |
| View = before / after | divider hidden, whole stage one image | slider removed from tab order (`hidden`), toggle shows pressed state with `aria-pressed="true"` |
| View = side | two images stacked (< 640 px) or side by side (>= 640 px) | slider hidden |
| Disabled (no result yet) | component not rendered; empty-state text instead | |

## Keyboard (APG slider pattern + team step sizes)
| Key | Result |
|---|---|
| Tab | focus moves to the grip, then to the toggle group |
| Left / Down | value - 5 |
| Right / Up | value + 5 |
| Page Down / Page Up | value -/+ 25 |
| Home / End | 0 (all enhanced) / 100 (all original) |
Values are clamped to 0-100; keys call `preventDefault()` so the page does not scroll.

## Pointer and touch
- Pointer down anywhere on the stage: move divider to that x, focus the grip, `setPointerCapture`.
- Stage has `touch-action: pan-y` (vertical swipes still scroll the page); grip has `touch-action: none`.
- Grip hit area 44 x 44 px minimum, full stage height for the line. (WCAG 2.5.8 floor is 24 px; we use 44 px on a touch-first app.)

## ARIA
```html
<div class="handle" role="slider" tabindex="0"
     aria-label="Before/after comparison"
     aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"
     aria-valuetext="50% original, 50% enhanced"
     aria-controls="compare-stage"></div>
<img alt="Original upload" ...>   <img alt="Enhanced 4x" ...>
```
`aria-valuetext` is updated on every change: `"{v}% original, {100-v}% enhanced"`. No live region: slider value changes are announced by the screen reader because focus is on the slider.

## Copy
- Captions: "Original" / "Enhanced 4x" (scale inserted).
- Toggle buttons: "Show original", "Show enhanced", "Side by side", "Zoom 100%".
- Hint under stage (shown once, dismissible): "Drag the divider or use the arrow keys to compare."

## Tokens
| Token | Value | Contrast |
|---|---|---|
| `--text` | #1a1d23 | 16.88:1 on #fff |
| `--muted` (captions) | #4a5160 | 7.96:1 on #fff |
| `--border` (stage) | #8a93a3 | 3.1:1 on #fff (non-text, >= 3:1) |
| grip | #fff fill, #111 2 px border | border 18.88:1 on white fill |
| focus ring | 2 px #fff + 2 px #111 | one of the two is >= 3:1 against any pixel |
| spacing | 8 px between toggle buttons, 16 px stage-to-toggles | |

## Acceptance criteria (for backlog item)
1. Arrows change `aria-valuenow` by 5, Page keys by 25, Home/End to 0/100, clamped.
2. Drag and tap position the divider on mouse and touch; vertical swipe on the stage scrolls the page.
3. Grip >= 44 x 44 px; focus ring visible on keyboard focus only.
4. Toggle group gives the same comparison without the slider.
5. axe: zero serious/critical violations on the compare view.

A runnable prototype of criteria 1-4 is in `compare-slider-prototype.html` with its verification in `compare-slider-prototype.md`.

## Checked against
- `../docs/apg-slider-pattern.md` (role, keys, valuetext, label, touch-AT warning -> button equivalents)
- `../docs/wcag22-target-size-minimum.md` (44 px grip; slider counts as one target)
- `../docs/wcag22-focus-appearance.md` (2 px solid perimeter, 3:1; AAA used as design rule)
- `../docs/mdn-aria-live-regions.md` (no live region needed for a focused slider)
