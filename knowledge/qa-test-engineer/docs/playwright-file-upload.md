# Playwright file upload (setInputFiles, filechooser)
Source: https://playwright.dev/docs/input
Retrieved: 2026-12-04
Applies to: Playwright docs "stable" as of 2026-12-04 (cross-checked locally with @playwright/test 1.65.2)

## Key points (section "Upload files")
- Use `locator.setInputFiles()` on an `<input type="file">`. Pass a path, an array of paths (multiple files), or a directory path.
- Relative paths "are resolved relative to the current working directory", so build absolute paths with `path.join(__dirname, ...)` as the docs' examples do.
- An empty array clears the selection: `setInputFiles([])`.
- Files can come from memory instead of disk: `setInputFiles({ name, mimeType, buffer })`. Useful for generated or hostile inputs without committing them.
- If there is no input element at hand (it is created dynamically), wait for the `filechooser` event: start `page.waitForEvent('filechooser')` *before* the click (no `await`), click, then `await fileChooser.setFiles(...)`.
- The same page notes that pointer actions such as `click()` auto-wait for the element to be attached, visible, stable, enabled to receive events and not obscured.

Also read (same date): https://playwright.dev/docs/api/class-filechooser. It confirms `fileChooser.setFiles(files, options)` takes the same file shapes, and its `timeout` option defaults to `0` (no timeout) unless changed via `actionTimeout` or `setDefaultTimeout`.

## What this means for SuperResolution
- Upload e2e tests use `page.getByLabel('<upload label>').setInputFiles(path.join(__dirname, '../fixtures/<file>'))`. This also checks that the input has an accessible label.
- Rejection cases (SVG, corrupt, wrong magic bytes behind a `.png` name) are best fed as in-memory buffers with a spoofed `name`/`mimeType`. That proves we sniff bytes rather than trusting the extension (see `upload-validation-security` skill and `../examples/02-upload-download-playwright.md`).
- Drag-and-drop and paste upload paths are not covered by `setInputFiles`; they need separate tests.
