# HTML `<progress>` element
Source: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/progress
Retrieved: 2026-12-04
Applies to: HTML Living Standard (`the-progress-element`); MDN Baseline "widely available" (since July 2015)

## Key facts
- Shows completion of a task, typically as a bar. Implicit ARIA role `progressbar`; **no `role` attribute permitted**.
- `max`: total work, must be > 0, default `1`.
- `value`: work done, between 0 and `max`. **No `value` attribute = indeterminate** ("an activity is ongoing with no indication of how long it is expected to take").
- No `min` attribute; minimum is always 0.
- To go back to indeterminate after setting a value you must `removeAttribute('value')`. `:indeterminate` matches that state for styling.
- Text between the tags is **not** an accessible label, only a fallback for very old browsers.

## Labelling
Give it an accessible name: a `<label>` (wrapping or `for=`), or `aria-label` / `aria-labelledby`.
When the bar describes loading of a page region, point the region at it with `aria-describedby` and set `aria-busy="true"` on the region, removing it when done.

## What this means for SuperResolution
- One `<progress id="enhance-progress" max="100">` labelled by a visible `<label>` whose text changes with the phase: "Downloading model", "Enhancing", "Encoding".
- Model download with unknown total size: remove `value` (indeterminate). Enhance with UpscalerJS `progress` callback: set `value` 0-100.
- Set `aria-busy="true"` on the result/compare region while working; remove it on done/cancel/error.
- The percentage itself is shown as visible text next to the bar, but is **not** placed in a live region on every tick (see `mdn-aria-live-regions.md`).
