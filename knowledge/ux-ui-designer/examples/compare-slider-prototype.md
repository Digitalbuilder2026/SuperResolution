# Compare slider prototype (runnable)
File: `compare-slider-prototype.html` (same folder). Self-contained, no dependencies, no network.

Demonstrates the spec in `compare-slider-spec.md`:
- `role="slider"` on a 44 px wide handle, `aria-valuemin/max/now`, `aria-valuetext` ("45% original, 55% enhanced"), `aria-label`.
- Keys: Left/Down -5, Right/Up +5, Page Down -25, Page Up +25, Home 0, End 100; clamped at the ends.
- Pointer: pressing anywhere on the image jumps the divider and captures the pointer; `touch-action: pan-y` on the stage so vertical page scroll still works on touch, `touch-action: none` on the handle.
- Two-tone focus ring (white 2 px + #111 outer) so it contrasts with any photo.
- Button equivalents "Show original" / "Show enhanced" (APG touch-AT warning).
- Placeholder hatched layers stand in for the real images.

Out of scope for the prototype: side-by-side mode, zoom to 100%, real images, RTL.

## Verified
Verification script (kept in scratchpad, reproduced here so anyone can rerun it):
```js
const { chromium } = require('playwright');
const path = process.argv[2];
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + path);
  const h = page.locator('[role=slider]');
  const now = () => h.getAttribute('aria-valuenow');
  const out = [];
  await page.keyboard.press('Tab');
  out.push('focused role=' + await page.evaluate(() => document.activeElement.getAttribute('role')));
  out.push('initial=' + await now());
  await page.keyboard.press('ArrowRight'); out.push('ArrowRight=' + await now());
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); out.push('ArrowLeft x2=' + await now());
  await page.keyboard.press('PageUp'); out.push('PageUp=' + await now());
  await page.keyboard.press('End'); out.push('End=' + await now());
  await page.keyboard.press('ArrowRight'); out.push('ArrowRight at max=' + await now());
  await page.keyboard.press('Home'); out.push('Home=' + await now());
  out.push('valuetext=' + await h.getAttribute('aria-valuetext'));
  const box = await page.locator('#compare').boundingBox();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.25, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  out.push('drag to 25%=' + await now());
  const hb = await h.boundingBox();
  out.push('handle hit area=' + Math.round(hb.width) + 'x' + Math.round(hb.height));
  await page.getByRole('button', { name: 'Show original' }).click(); out.push('Show original=' + await now());
  const snap = await page.locator('body').ariaSnapshot();
  out.push('aria snapshot:\n' + snap);
  console.log(out.join('\n'));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
```
Exact command run on 2026-12-04:
```
cd /home/user/SuperResolution && node /tmp/claude-0/s/384962249436/scratchpad/knowledge-work/ux-ui-designer/verify-slider.js /home/user/SuperResolution/knowledge/ux-ui-designer/examples/compare-slider-prototype.html
```
Real output:
```
focused role=slider
initial=50
ArrowRight=55
ArrowLeft x2=45
PageUp=70
End=100
ArrowRight at max=100
Home=0
valuetext=0% original, 100% enhanced
drag to 25%=25
handle hit area=44x360
Show original=100
aria snapshot:
- heading "Before / after" [level=1]
- img "Enhanced 4x": Enhanced
- img "Original upload": Original
- slider "Before/after comparison"
- group "Comparison view":
  - button "Show original"
  - button "Show enhanced"
```
Not verified: screen reader speech (no NVDA/VoiceOver here), real touch devices, focus-ring contrast measured on screen. Those belong to the accessibility-compat-tester's manual pass.
