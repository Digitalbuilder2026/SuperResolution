# Example: tensor leak check with tf.tidy / dispose (Node, cpu backend)

Pattern for a leak assertion: record `tf.memory().numTensors` before a run, run the
work, and check the count is back to that baseline afterwards. The same check goes in
Vitest tests (with QA) and in the worker after each enhance.

What the script shows:
1. Synchronous chains go inside `tf.tidy()`. Only the returned tensor survives.
2. `tf.tidy()` cannot take an async function. Tensors you get from async code (like
   `upscaler.upscale(..., { output: 'tensor' })`) must be disposed by hand in `finally`.
3. A deliberate leak is caught by the same check, so the check really works.
4. Patch loop: each patch result is read and then disposed, so the tensor count stays the
   same however many patches there are.

Run it with the repo's `@tensorflow/tfjs@4.11.0` (pinned). In Node, the package
`@tensorflow/tfjs` (not `tfjs-node`) uses the plain JS `cpu` backend.

## Code (`tensor-leak-check.mjs`)

```js
// tensor-leak-check.mjs: run from a folder whose node_modules has @tensorflow/tfjs@4.11.0
import * as tf from '@tensorflow/tfjs';

/** Throws if numTensors is not back at baseline after fn resolves. */
async function assertNoLeak(label, fn) {
  const before = tf.memory().numTensors;
  await fn();
  const after = tf.memory().numTensors;
  const ok = after === before;
  console.log(`${ok ? 'PASS' : 'LEAK'} ${label}: numTensors ${before} -> ${after}`);
  if (!ok) throw new Error(`${label} leaked ${after - before} tensor(s)`);
}

await tf.setBackend('cpu');
await tf.ready();
console.log('tfjs', tf.version.tfjs, 'backend', tf.getBackend());

// Stand-in for a model: 2x bilinear upscale of a 3-channel image, values kept in 0..255.
const fakeModel = (x) => tf.tidy(() =>
  tf.image.resizeBilinear(x.expandDims(0), [x.shape[0] * 2, x.shape[1] * 2]).squeeze([0]).clipByValue(0, 255));

// 1) Sync chain in tf.tidy: intermediates freed, caller disposes the result.
await assertNoLeak('tidy chain', async () => {
  const input = tf.randomUniform([16, 16, 3], 0, 255);
  const out = tf.tidy(() => fakeModel(input.toFloat()).round().toInt());
  console.log('  out shape', out.shape.join('x'), 'dtype', out.dtype);
  tf.dispose([input, out]);
});

// 2) Async work: tidy cannot span an await, so dispose in finally.
await assertNoLeak('async + finally', async () => {
  const input = tf.randomUniform([16, 16, 3], 0, 255);
  let out;
  try {
    out = fakeModel(input);
    const pixels = await out.data();   // async read, does not block (matters on webgl)
    console.log('  read', pixels.length, 'values');
  } finally {
    tf.dispose([input, out]);
  }
});

// 3) Patch loop: each patch result is read then disposed.
await assertNoLeak('patch loop (16 patches)', async () => {
  const image = tf.randomUniform([64, 64, 3], 0, 255);
  for (let y = 0; y < 64; y += 16) {
    for (let x = 0; x < 64; x += 16) {
      const patchOut = tf.tidy(() => fakeModel(image.slice([y, x, 0], [16, 16, 3])));
      await patchOut.data();
      patchOut.dispose();
    }
  }
  image.dispose();
});

// 4) Deliberate leak: the same check must catch it.
let leaked;
try {
  await assertNoLeak('deliberate leak', async () => {
    const a = tf.ones([4, 4]);
    leaked = a.square();               // never disposed
    a.dispose();
  });
} catch (e) {
  console.log('  caught as expected:', e.message);
  leaked.dispose();
}

console.log('final numTensors', tf.memory().numTensors);
```

## Verified

Ran on 2026-12-04 with Node v22.23.5 and the repo's `@tensorflow/tfjs@4.11.0`. The code
block above was extracted unchanged into `tensor-leak-check.mjs` in a scratch folder
(`awk '/^```js/{f=1;next}/^```/{f=0}f' tensor-leak-check.md > tensor-leak-check.mjs`)
whose `node_modules` is a symlink to the repo's `node_modules`. The tfjs banner about
`tfjs-node` is expected: in Node we deliberately use the `cpu` backend.

Command:

```
cd /tmp/claude-0/s/384962249436/scratchpad/knowledge-work/browser-performance-engineer/leak && node tensor-leak-check.mjs; echo "exit=$?"
```

Output:

```
tfjs 4.11.0 backend cpu

============================
Hi, looks like you are running TensorFlow.js in Node.js. To speed things up dramatically, install our node backend, visit https://github.com/tensorflow/tfjs-node for more details. 
============================
  out shape 32x32x3 dtype int32
PASS tidy chain: numTensors 0 -> 0
  read 3072 values
PASS async + finally: numTensors 0 -> 0
PASS patch loop (16 patches): numTensors 0 -> 0
LEAK deliberate leak: numTensors 0 -> 1
  caught as expected: deliberate leak leaked 1 tensor(s)
final numTensors 0
exit=0
```
