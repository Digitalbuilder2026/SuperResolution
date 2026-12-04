# Example: keyboard and single-pointer test for the compare slider

File: `slider-keyboard.cjs` (same folder).

## What it checks (fixture follows the WAI-ARIA APG slider pattern)
- `role="slider"`, `aria-label="Before/after comparison"`, `aria-valuemin=0`, `aria-valuemax=100`,
  `aria-valuenow`, plus `aria-valuetext` ("50% original, 50% enhanced") because a bare number is not
  meaningful for a compare divider.
- Reachable with one `Tab` (SC 2.1.1), found by role + name (`getByRole('slider', { name })`).
- Right/Up +5, Left/Down -5, PageUp/PageDown +/-25, Home = 0, End = 100, clamped at both ends.
- `aria-valuetext` updates with the value.
- SC 2.5.7 Dragging Movements: a single click on the track moves the divider (no drag needed).
- Visible focus style via `:focus-visible` (not asserted automatically; check by eye).
- Each browser that is not installed is printed as `SKIPPED`, never counted as a pass.

## Verified
Environment: Node v22.23.5, Playwright 1.63.0 (`/opt/node-tools`), browsers in `/opt/pw-browsers`
(Chromium only). Run on 2026-12-04.

Command (from this folder):
```
NODE_PATH=/opt/node-tools/node_modules node slider-keyboard.cjs; echo "exit=$?"
```
Output:
```
PASS    chromium 158.0.8127.88: 10 key checks + Tab focus + valuetext + track click
SKIPPED firefox: browserType.launch: Executable doesn't exist at /opt/pw-browsers/firefox-1543/firefox/firefox
SKIPPED webkit: browserType.launch: Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh
exit=0
```
**Browsers actually tested: Chromium 158 only.** Firefox and WebKit were not available (we were told not to
run `playwright install`), so the Firefox and Safari columns of the matrix are still open.

Mutation check (proves the test can fail): a scratch copy with `STEP = 1` instead of `5`:
```
sed 's/STEP = 5/STEP = 1/' slider-keyboard.cjs > $SCRATCH/slider-mutant.cjs && NODE_PATH=/opt/node-tools/node_modules node $SCRATCH/slider-mutant.cjs
FAIL    chromium 158.0.8127.88: ArrowRight: expected 55, got 51; ArrowUp: expected 60, got 52; ArrowLeft: expected 55, got 51
SKIPPED firefox: ...
SKIPPED webkit: ...
exit=1
```
