# MDN: aria-live attribute
Source: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-live
Retrieved: 2026-12-04
Applies to: WAI-ARIA `aria-live` (MDN page last modified 2025-09-23)

## Key points
- Screen readers focus on one part of the page; updates elsewhere go unnoticed unless announced.
- Values: `off` (default, only announced if the user is on that region), `polite` (announced at the next
  graceful moment, does not interrupt), `assertive` (announced immediately, may clear the speech queue).
- Put `aria-live` on an element that exists (empty) **before** the update, then change its content.
  The region does not receive focus.
- A live region includes its descendants; the value is inherited from the nearest ancestor with a valid value.
- Related: `aria-atomic` (read the whole region), `aria-relevant` (which changes count), `aria-busy`
  (hold announcements while updating). The `alert` role does not need `aria-live`.
- MDN warns not to use `assertive` unless the interruption is imperative.

## What this means for SuperResolution
- One empty `aria-live="polite"` status element in the initial HTML. Write short messages to it for:
  model downloading, enhancement started, done ("Enhanced image ready, 4x"), cancelled.
- Do **not** write every progress percent into the live region (the `<progress>` element carries the number).
- Errors (file rejected, out of memory): `role="alert"` or the polite region plus visible text; avoid
  `assertive` for routine messages.
- The honesty warning ("AI adds detail that was not in the original") is static text near the result, not
  a live announcement on every run.
- Test: check the region's text in e2e; confirm real speech output in NVDA and VoiceOver manually.
