# WCAG 2.2 SC 2.5.8 Target Size (Minimum)
Source: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
Retrieved: 2026-12-04
Applies to: WCAG 2.2, Success Criterion 2.5.8, Level AA

## The rule
Pointer targets must be at least **24 x 24 CSS pixels**, unless one of five exceptions applies:
- **Spacing**: an undersized target passes if a 24 px diameter circle centred on its bounding box does not intersect another target or another undersized target's circle.
- **Equivalent**: another control on the same page does the same thing and meets the size.
- **Inline**: target sits in a sentence / is limited by the line-height of surrounding text.
- **User agent control**: size set by the browser and not modified by the author.
- **Essential**: the size/position is essential to the information (e.g. map pins) or legally required.

## Details worth remembering
- "At least 24 by 24" means a solid axis-aligned 24 x 24 square must fit fully inside the target. A 24 px *circle* is undersized (the square does not fit inside it) and can only pass via spacing.
- Note 1: a target where a value is chosen by position inside it (sliders, gradient pickers) counts as **one target**.
- The Understanding text encourages meeting the size anyway, and suggests the stricter 44 x 44 px of SC 2.5.5 (AAA) for important controls. 24 px was chosen because the criterion covers all pointers (mouse, stylus), not just touch.

## What this means for SuperResolution
- Every button, segmented-control option (mode, scale, quality, format), the Cancel button and the Download button: min 44 x 44 px hit area (we aim above the AA floor because this is a mobile-first, touch-heavy app).
- Compare slider thumb: visible handle can be slim, but its hit area is at least 44 x 44 px. Do not rely on the "one target" note alone; a thin line is hard to grab on touch.
- Do not use round 24 px icon buttons (e.g. a "remove image" x): they fail the size test and need spacing; make them 44 px squares or pills.
- Inline links in the privacy note and honesty warning are covered by the inline exception, but keep line-height >= 1.5.
