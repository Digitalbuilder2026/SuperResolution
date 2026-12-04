# WCAG 2.2 SC 2.5.8 Target Size (Minimum) (AA)
Source: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
Retrieved: 2026-12-04
Applies to: WCAG 2.2, Success Criterion 2.5.8, Level AA (new in 2.2)

## The rule
Pointer targets are at least **24 by 24 CSS pixels**, except:
- **Spacing:** an undersized target passes if a 24 px diameter circle centred on its bounding box does not
  intersect another target or another undersized target's circle.
- **Equivalent:** another control on the same page does the same thing and meets the size.
- **Inline:** links/targets inside a sentence or limited by text line-height.
- **User agent control:** browser default controls not resized by the author.
- **Essential:** the exact size/position is essential or legally required (e.g. map pins).

## Details worth remembering
- "At least 24 by 24" means an axis-aligned 24x24 square fits fully inside the target. A 24 px circle
  does **not** pass on size (rounded corners leave no full square); it can still pass via spacing.
- Note 1: targets where the value is chosen by position (sliders, colour gradients) count as **one target**.
- 24 px is a minimum for all pointer types. The stricter 2.5.5 (AAA) uses 44x44.

## What this means for SuperResolution
- Buttons (Choose image, Enhance, Cancel, Download), scale/mode/quality options, and the export format
  options: at least 24x24, aim for 44x44 on mobile since the app is mobile first.
- The compare slider thumb is part of one slider target; the whole track counts. Still make the thumb big
  enough to grab by touch.
- Small icon buttons (e.g. close on an error banner) need either 24x24 or clear spacing.
- axe-core does not reliably prove this; measure with `locator.boundingBox()` in e2e or by hand.
