// Timing harness: model load, warmup and enhance are measured SEPARATELY with
// performance.mark/measure (Option A: show "model load" and "enhance" as two numbers).
// Globals from the UMD scripts: tf, Upscaler, ESRGANSlim4x.
/* global tf, Upscaler, ESRGANSlim4x */

const MODEL_URL = '/nm/@upscalerjs/esrgan-slim/models/x4/model.json'; // self-hosted copy, no CDN
const PATCH = { patchSize: 64, padding: 2 };

/** Run fn between two marks and record a measure; returns fn's result. */
async function timed(name, fn) {
  performance.mark(`${name}:start`);
  try {
    return await fn();
  } finally {
    performance.mark(`${name}:end`);
    performance.measure(name, `${name}:start`, `${name}:end`);
  }
}

/** One enhance of a [h,w,3] tensor. The readback (data()) is INSIDE the timed span:
 *  on webgl, work is queued asynchronously and only finishes when the pixels are read. */
async function enhanceOnce(upscaler, input) {
  const out = await upscaler.upscale(input, { ...PATCH, output: 'tensor' });
  try {
    await out.data();
    return out.shape.join('x');
  } finally {
    out.dispose();
  }
}

async function main() {
  if (!(await tf.setBackend('webgl'))) await tf.setBackend('cpu'); // resolves false on failure
  await tf.ready();

  const input = tf.tidy(() => tf.randomUniform([64, 64, 3], 0, 255).round()); // stand-in 64x64 photo

  // 1) Load once: weights fetch + model build.
  const upscaler = await timed('model-load', async () => {
    const u = new Upscaler({ model: { ...ESRGANSlim4x, path: MODEL_URL } });
    await u.ready;
    return u;
  });
  // 2) Warmup = one real upscale of a dummy input with the SAME shape and options.
  //    Measured here: upscaler.warmup([PATCH]) alone left enhance-1 ~2x slower than later runs
  //    (see README), because the upscale path compiles more shaders than model.predict.
  await timed('warmup', async () => {
    const dummy = tf.zeros(input.shape);
    try { await enhanceOnce(upscaler, dummy); } finally { dummy.dispose(); }
  });
  const baseline = tf.memory().numTensors;

  // 3) Enhance only, several times, model already loaded.
  let outShape = '';
  for (let i = 1; i <= 3; i++) outShape = await timed(`enhance-${i}`, () => enhanceOnce(upscaler, input));
  const afterRuns = tf.memory().numTensors;
  await upscaler.dispose();

  // 4) The mistake the lab warns about: load + enhance inside one timed span (fresh instance).
  await timed('naive-load-plus-enhance', async () => {
    const u = new Upscaler({ model: { ...ESRGANSlim4x, path: MODEL_URL } });
    await u.ready;
    await enhanceOnce(u, input);
    await u.dispose();
  });
  input.dispose();

  const ms = Object.fromEntries(
    performance.getEntriesByType('measure').map((m) => [m.name, Math.round(m.duration * 10) / 10]),
  );
  const gl = document.createElement('canvas').getContext('webgl');
  const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
  window.__result = {
    tfjs: tf.version.tfjs, backend: tf.getBackend(),
    glRenderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'n/a', input: '64x64x3', output: outShape,
    ms, numTensors: { baselineAfterWarmup: baseline, afterThreeRuns: afterRuns, final: tf.memory().numTensors },
  };
}

main().catch((e) => { window.__result = { error: String(e && e.stack || e) }; });
