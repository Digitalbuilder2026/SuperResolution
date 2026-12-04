// Example 2: keyboard + single-pointer test for the before/after compare slider (APG slider pattern).
// Run: NODE_PATH=<dir with playwright>/node_modules node slider-keyboard.cjs
// Tries chromium, firefox and webkit; browsers that are not installed are reported as SKIPPED, not passed.
const pw = require('playwright');

const html = `<!doctype html><html lang="en"><head><title>Compare slider fixture</title>
<style>#track{position:relative;width:400px;height:32px;background:#ddd}
#thumb{position:absolute;top:0;width:24px;height:32px;margin-left:-12px;background:#036}
#thumb:focus-visible{outline:3px solid #000;outline-offset:2px}</style></head><body><main>
<h1>Compare</h1>
<div id="track">
  <div id="thumb" role="slider" tabindex="0" aria-label="Before/after comparison"
       aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" aria-valuetext="50% original, 50% enhanced"></div>
</div>
<script>
  const thumb = document.getElementById('thumb'), track = document.getElementById('track');
  const STEP = 5, PAGE = 25;
  function set(v) {
    v = Math.max(0, Math.min(100, Math.round(v)));
    thumb.setAttribute('aria-valuenow', String(v));
    thumb.setAttribute('aria-valuetext', v + '% original, ' + (100 - v) + '% enhanced');
    thumb.style.left = v + '%';
  }
  set(50);
  thumb.addEventListener('keydown', (e) => {
    const now = Number(thumb.getAttribute('aria-valuenow'));
    const map = { ArrowRight: now + STEP, ArrowUp: now + STEP, ArrowLeft: now - STEP, ArrowDown: now - STEP,
                  PageUp: now + PAGE, PageDown: now - PAGE, Home: 0, End: 100 };
    if (e.key in map) { set(map[e.key]); e.preventDefault(); }
  });
  // WCAG 2.5.7: a single click/tap on the track moves the divider, no drag needed.
  track.addEventListener('click', (e) => { const r = track.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); thumb.focus(); });
</script></main></body></html>`;

// [key, expected aria-valuenow after the key press]
const steps = [['ArrowRight', 55], ['ArrowUp', 60], ['ArrowLeft', 55], ['ArrowDown', 50],
               ['PageUp', 75], ['End', 100], ['ArrowRight', 100], ['Home', 0], ['ArrowLeft', 0], ['PageDown', 0]];

async function runIn(name) {
  let browser;
  try { browser = await pw[name].launch(); }
  catch (e) { return { name, status: 'SKIPPED', detail: e.message.split('\n')[0] }; }
  const page = await browser.newPage();
  await page.setContent(html);
  const fails = [];
  await page.keyboard.press('Tab');                       // reach the slider by keyboard only
  const slider = page.getByRole('slider', { name: 'Before/after comparison' });
  if (!(await slider.evaluate((el) => el === document.activeElement))) fails.push('Tab did not focus slider');
  for (const [key, want] of steps) {
    await page.keyboard.press(key);
    const got = Number(await slider.getAttribute('aria-valuenow'));
    if (got !== want) fails.push(`${key}: expected ${want}, got ${got}`);
  }
  const vt = await slider.getAttribute('aria-valuetext');
  if (vt !== '0% original, 100% enhanced') fails.push(`valuetext was "${vt}"`);
  // Single-pointer alternative: click at 75% of the track width.
  const box = await page.locator('#track').boundingBox();
  await page.mouse.click(box.x + box.width * 0.75, box.y + box.height / 2);
  const afterClick = Number(await slider.getAttribute('aria-valuenow'));
  if (afterClick !== 75) fails.push(`track click: expected 75, got ${afterClick}`);
  const version = browser.version();
  await browser.close();
  return { name: `${name} ${version}`, status: fails.length ? 'FAIL' : 'PASS', detail: fails.join('; ') || `${steps.length} key checks + Tab focus + valuetext + track click` };
}

(async () => {
  const results = [];
  for (const b of ['chromium', 'firefox', 'webkit']) results.push(await runIn(b));
  for (const r of results) console.log(`${r.status.padEnd(7)} ${r.name}: ${r.detail}`);
  const ran = results.filter((r) => r.status !== 'SKIPPED');
  process.exit(ran.length > 0 && ran.every((r) => r.status === 'PASS') ? 0 : 1);
})();
