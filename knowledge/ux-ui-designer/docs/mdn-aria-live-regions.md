# ARIA live regions
Source: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
Retrieved: 2026-12-04
Applies to: WAI-ARIA 1.2 live region attributes (`aria-live`, `aria-atomic`, `aria-relevant`), MDN guide last modified 2026-09-11

## Key facts
- `aria-live="polite"`: announced when the user is idle. Normally the only value you need.
- `aria-live="assertive"`: interrupts current speech; MDN calls it potentially "extremely annoying and disruptive"; use only for time-critical messages.
- `aria-live="off"` does not mean silent; it means announce only when focus is in the element.
- Announcements are plain text; buttons/links inside are not conveyed.
- **Put live regions in the initial markup, empty**, then change their content. If created by script, delay the first update to a later task. Only dynamic changes are announced.
- `role="status"` (implicitly polite) and `role="log"`: add a redundant `aria-live="polite"` for compatibility. `role="alert"` is usually announced even if present at load; adding `aria-live="assertive"` to it can double-speak on VoiceOver iOS.
- `progressbar` is listed as a hybrid widget/live region.
- `aria-atomic="true"` reads the whole region rather than only the changed part (MDN's clock example: without it, "17:34" is read as just "34").

## What this means for SuperResolution
- One `<p id="sr-status" role="status" aria-live="polite" aria-atomic="true">` present at load, empty. Messages: start ("Enhancing started, 4x, Balanced"), finish ("Done. Enhanced to 2048 by 1536 in 6.2 seconds"), cancel ("Enhancement cancelled"). **Not every percent.**
- Errors and file rejections go into a separate `role="alert"` element (no extra `aria-live`).
- Use `aria-atomic="true"` on the status line so timing strings are read in full.
- The honesty warning is static content, not a live region; it is shown next to the result and linked with `aria-describedby` from the Download button so it is heard before exporting.
