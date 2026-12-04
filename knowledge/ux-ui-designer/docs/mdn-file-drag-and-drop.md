# File drag and drop (HTML Drag and Drop API)
Source: https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API/File_drag_and_drop
Retrieved: 2026-12-04
Applies to: HTML Drag and Drop API (HTML Living Standard), MDN guide last modified 2026-08-22

## Pattern MDN recommends
- Back the drop zone with a real `<input type="file" accept="image/*">` inside a `<label>`, so the same element can be **clicked or dropped on**. MDN frames the input as "alternative functionality" for users who cannot or will not drag.
- Listen for `drop` on the zone. Also cancel `drop` on `window` when a file is dragged, otherwise the browser may open/download the file when it misses the zone. Only cancel when `dataTransfer.items` contains `kind === "file"`, so links keep default behaviour.
- `dragover` **must be cancelled** (preventDefault) for `drop` to fire. Set `dataTransfer.dropEffect = "copy"` for images, `"none"` for non-images or when outside the zone.
- `dragstart`/`dragend` do **not** fire for files dragged in from the OS; use `dragenter`/`dragleave` to show the "drop here" highlight.
- Read files with `DataTransferItem.getAsFile()`; wire the input's `change` event to the same handler.
- Release preview memory with `URL.revokeObjectURL()` when clearing.

## Caveat about MDN's sample
MDN hides the input with `display: none` and relies on clicking the label. A `display:none` input is **not keyboard-focusable**, so the label alone is not reachable with Tab. For our app the keyboard path must be a real focusable control (visually hidden input with a visible focus style on its label, or a separate `<button>` that calls `input.click()`). This is our accessibility inference, not a statement on the MDN page.

## What this means for SuperResolution
- Upload zone = `<label>` containing a visually hidden (not `display:none`) `<input type="file" accept="image/png,image/jpeg,image/webp">` plus a visible "Choose image" button-styled span; focus ring shown on the zone when the input is focused.
- States: idle, drag-over (highlight + copy "Drop to load image"), drag-over-invalid (copy "Only PNG, JPG or WebP images"), rejected (type/size message in a `role="alert"`).
- One handler for drop, picker and paste. Paste (Ctrl/Cmd+V) is in our flow but was **not** covered by a fetched official page in this pass; the frontend engineer should check MDN's `paste` event / `ClipboardEvent.clipboardData` docs before implementing.
- Revoke object URLs when a new image replaces the old one (privacy and memory).
