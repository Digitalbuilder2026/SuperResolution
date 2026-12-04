# WAI-ARIA APG: Slider pattern
Source: https://www.w3.org/WAI/ARIA/apg/patterns/slider/
Retrieved: 2026-12-04
Applies to: WAI-ARIA Authoring Practices Guide (APG), slider pattern (page has no version number)

## Keyboard
- Right Arrow / Up Arrow: increase by one step. Left Arrow / Down Arrow: decrease by one step.
- Home: first allowed value. End: last allowed value.
- Page Up / Page Down are optional, for a step bigger than the arrow step.
- Focus goes on the thumb (the part a mouse user would move).
- The APG notes that reversing direction can sometimes feel more natural; we keep the default.

## Roles, states, properties
- The focusable control has `role="slider"`.
- `aria-valuenow`, `aria-valuemin`, `aria-valuemax` are set as decimal values.
- If the number alone is not user friendly, set `aria-valuetext` to a readable string.
- Visible label -> `aria-labelledby`; otherwise `aria-label`.
- Vertical sliders set `aria-orientation="vertical"` (default is horizontal).

## Caveat from the page
The APG warns that some touch screen reader users may struggle with custom sliders, because the AT gestures
for increase/decrease have to be turned into key events, and that convention "may not be fully implemented
by some assistive technologies". It says to test with AT on touch devices before shipping.

## What this means for SuperResolution
- Compare divider: `role="slider"`, `aria-label="Before/after comparison"`, min 0, max 100, `aria-valuenow`,
  and `aria-valuetext` like "60% original, 40% enhanced" (a bare "60" says nothing).
- Arrows +/-5 (team checklist), Home/End, optional PageUp/PageDown (+/-25 in our example).
- Must do a real VoiceOver iOS / TalkBack pass on the slider because of the touch caveat. If that fails,
  an alternative such as a native `<input type="range">` or a "Show original / Show enhanced" toggle is a fallback
  to raise with ux-ui-designer.
- Tested in `../examples/slider-keyboard.cjs`.
