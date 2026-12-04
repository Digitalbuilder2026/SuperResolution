# WCAG 2.2 SC 2.4.13 Focus Appearance
Source: https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html
Retrieved: 2026-12-04
Applies to: WCAG 2.2, Success Criterion 2.4.13, **Level AAA** (stated on the page)

## Conformance level - read first
The page marks this SC as **Level AAA**. Our target is AA, so it is not a hard requirement. The page says it is closely related to 2.4.7 Focus Visible (a visible indicator must exist) and 1.4.11 Non-text Contrast (components need adequate contrast in each state). We adopt 2.4.13 as our *design rule* because it gives a concrete, testable recipe for a "visible" focus ring; we did not fetch the 2.4.7 / 2.4.11 pages in this pass.

## The rule
When keyboard focus is visible, an area of the indicator must:
1. be at least as large as a **2 CSS px thick perimeter** of the unfocused component, and
2. have **3:1 contrast** between the same pixels in focused vs unfocused state.

Exceptions: indicator is set by the user agent and cannot be changed, or author left both indicator and its background unmodified.

## Notes from the Understanding text
- Shadows/glows outside the component do not count toward the component's perimeter.
- The simplest way to pass is a **solid outline at least 2 px thick**. It need not literally be an outline, just at least that area.
- For non-rectangular components the outline may follow the shape or its bounding box.
- Anti-aliased pixels can be ignored in contrast calculations.

## What this means for SuperResolution
- Global focus style: `outline: 3px solid var(--focus); outline-offset: 2px;` with `--focus: #1d4ed8` (6.7:1 on white). Use `:focus-visible` so mouse clicks do not show the ring.
- The compare slider handle sits **on top of an arbitrary photo**, so no single colour can guarantee 3:1. Use a two-tone ring: 2 px white inner + 2 px near-black (#111111) outer. One of the two rings always contrasts >= 3:1 with any image pixel (white vs black is 21:1).
- Never remove outlines without a replacement; the accessibility tester checks this with keyboard-only passes.
