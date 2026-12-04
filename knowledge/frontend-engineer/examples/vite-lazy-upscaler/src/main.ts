type Engine = Awaited<ReturnType<typeof import('./enhance/engine').initEngine>>;

let enginePromise: Promise<Engine> | undefined;

/** Load once; concurrent clicks share the same promise; a failed load can be retried. */
function loadEngine(): Promise<Engine> {
  enginePromise ??= import('./enhance/engine')
    .then((m) => m.initEngine())
    .catch((err: unknown) => { enginePromise = undefined; throw err; });
  return enginePromise;
}

const statusEl = document.querySelector<HTMLParagraphElement>('#status');
const button = document.querySelector<HTMLButtonElement>('#enhance');
if (!statusEl || !button) throw new Error('markup missing');

button.addEventListener('click', async () => {
  statusEl.textContent = 'Loading enhancement engine…';
  const t0 = performance.now();
  try {
    const engine = await loadEngine();
    const loadMs = Math.round(performance.now() - t0);
    // Real app: new engine.Upscaler({ model }) then time upscale() separately ("enhance" time).
    statusEl.textContent = `Engine ready: tfjs ${engine.tfVersion}, backend ${engine.backend}, ` +
      `Upscaler is ${typeof engine.Upscaler}, load ${loadMs} ms`;
  } catch (err: unknown) {
    statusEl.textContent = `Could not load the engine: ${err instanceof Error ? err.message : String(err)}`;
  }
});
