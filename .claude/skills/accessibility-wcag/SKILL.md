---
name: accessibility-wcag
description: "Accessibility requirements (WCAG 2.2 AA) for the app: keyboard access, focus, labels, live regions for progress, contrast, the accessible comparison slider, and automated axe checks. Use when building or reviewing any UI."
---
# Accessibility (WCAG 2.2 AA)

## Checklist
- All controls reachable and operable by keyboard; visible focus outline (≥ 3:1 contrast).
- Drop zone is also a real `<button>`/`<input type="file">` with a label.
- Comparison slider: `role="slider"`, `aria-valuemin=0`, `aria-valuemax=100`, `aria-valuenow`, `aria-label="Before/after comparison"`; arrows ±5, Home/End.
- Progress: `<progress>` with label + `aria-live="polite"` text for start/finish/error (not every percent).
- Images: original and enhanced have meaningful `alt` ("Original upload", "Enhanced 4×").
- Text contrast ≥ 4.5:1, UI components ≥ 3:1; target size ≥ 24×24 px.
- Respect `prefers-reduced-motion` and `prefers-color-scheme`.
- Errors announced and described in text, not colour only.

## Testing
- Automated: `@axe-core/playwright` in e2e — zero serious/critical violations.
- Manual: keyboard-only pass; screen reader pass (NVDA + Firefox, VoiceOver + Safari).
