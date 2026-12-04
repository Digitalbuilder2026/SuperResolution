# WAI-ARIA APG: Slider pattern
Source: https://www.w3.org/WAI/ARIA/apg/patterns/slider/
Retrieved: 2026-12-04
Applies to: WAI-ARIA Authoring Practices Guide (APG), Slider pattern (WAI-ARIA 1.2 roles/properties)

## What the pattern is
A slider lets the user pick a value inside a range by moving a thumb along a track. Keyboard focus goes on the thumb (the thing a mouse user would drag), not on the track.

## Keyboard (required unless marked optional)
| Key | Effect |
|---|---|
| Right Arrow, Up Arrow | increase by one step |
| Left Arrow, Down Arrow | decrease by one step |
| Home | jump to the minimum |
| End | jump to the maximum |
| Page Up / Page Down (optional) | bigger step up / down |

APG notes that reversing a direction can sometimes be more intuitive; for a horizontal left-to-right comparison divider there is no reason to reverse anything.

## Roles, states, properties
- Focusable element has `role="slider"`.
- `aria-valuenow` = current value (decimal), `aria-valuemin`, `aria-valuemax` = range bounds.
- `aria-valuetext` when the raw number is not user-friendly (APG's example: a weekday stored as a number should be read as "Monday").
- Label: `aria-labelledby` pointing at a visible label if one exists, otherwise `aria-label`.
- `aria-orientation="vertical"` only for vertical sliders; default is horizontal.

## Warning on the page (important)
APG warns that some touch-based assistive technologies may not yet generate the key events needed to operate a custom slider, and that authors "should fully test slider widgets using assistive technologies on devices where touch is a primary input mechanism" before production use.

## What this means for SuperResolution
- The before/after divider is a horizontal `role="slider"` on the visible handle, range 0-100 (percent of width showing the original).
- Implement all required keys plus Page Up/Down. Team convention (accessibility-wcag skill): arrows move 5, Page Up/Down move 25, Home = 0, End = 100.
- Provide `aria-valuetext`, because "50" alone means nothing: e.g. "50% original, 50% enhanced".
- Because of the touch-AT warning, the compare view needs a non-slider equivalent: a "Show original / Show enhanced / Side by side" toggle group made of ordinary buttons. That keeps the comparison usable when slider gestures do not work.
- The accessibility tester must include VoiceOver iOS and TalkBack in the slider test pass.
