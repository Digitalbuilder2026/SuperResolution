# WCAG 2.2 SC 2.5.7 Dragging Movements (AA)
Source: https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html
Retrieved: 2026-12-04
Applies to: WCAG 2.2, Success Criterion 2.5.7, Level AA (new in 2.2)

## The rule
Anything that is operated by dragging must also be possible with a **single pointer without dragging**,
unless dragging is essential or the behaviour is the browser's own and not changed by the author.

## Key points
- Dragging = press, hold, move, release. Some users (tremor, head pointer, eye gaze, speech mouse) cannot
  hold and move at the same time.
- The page's own slider example: clicking/tapping anywhere on the track moves the thumb there.
- A text/number input beside a slider is also an acceptable alternative.
- **Keyboard support does not satisfy this SC by itself.** The page says 2.1.1 and 2.5.7 "are evaluated
  independently"; a touch user may have no keyboard.
- The alternative must not itself be a path-based gesture like a swipe (that would hit 2.5.1 Pointer Gestures).
- Browser-provided scrolling is out of scope; custom scrolling/panning code is in scope.
- Sufficient technique: G219. Failure: F108.

## What this means for SuperResolution
- Compare slider: click/tap on the track must jump the divider (asserted in `../examples/slider-keyboard.cjs`).
- If we add a "zoom to 100%" view with drag-to-pan, we need pan buttons or another non-drag method.
- Drop zone: drag-and-drop upload is fine because the "Choose image" button/file input is the
  single-pointer alternative; it must be present and visible.
