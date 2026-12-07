# Build plan: SuperResolution v0.1 (first working app)

Owner: project-lead (Margo) · Date: 2026-12-04 · Status: approved for execution
Backlog: `docs/backlog.md` · Traceability: `docs/traceability.md` · Decisions: `docs/decisions.md` (rows dated 2026-12-04, "Decided by: project-lead")

## 0. What "done" looks like

On a clean checkout with Node 22:

```
npm ci && npm test && npm run build && npm run e2e
```

all pass in this container with **no network access to anything except 127.0.0.1**. In the built app a user can:

1. Upload a PNG/JPEG/WebP/GIF (or click one of two committed sample photos).
2. Pick a scale (2x, 3x, 4x) and a quality (Fast = ESRGAN slim, Balanced = ESRGAN medium), and enhance in the browser, inside a Web Worker, with progress and Cancel.
3. See **model-load time and enhance time as two separate numbers**.
4. See the **honesty warning** when the uploaded image's longest side is under 64 px.
5. Compare **bicubic baseline vs AI result** with an accessible before/after slider.
6. Turn on **Test mode**: the app treats the upload as ground truth, shrinks it with bicubic, restores it with bicubic and with the model, and shows PSNR (cv2.PSNR convention: R, G, B, MAX 255, no crop) and SSIM. MSE = 0 shows **"identical (no error)"**.
7. Export the result as PNG, JPEG or WebP (`<stem>_enhanced_<scale>x.<ext>`).
8. Open **How it works** and **Resources** pages from the app header.

Plus: README with run and deploy steps, CI + deploy workflows ready (deploy not run), every expert's output peer-reviewed, a "who did what" build report. The orchestrator commits and pushes to `main`; experts never commit.

## 1. Decisions this plan rests on (details in `docs/decisions.md`)

| ID | Decision |
|---|---|
| PL-01 | **Models shipped in v0.1:** `esrgan-slim` and `esrgan-medium` at **x2, x3, x4** (6 models, about 11 MB total). **Not shipped:** `esrgan-thick` (about 28 MB per scale), `maxim-deblurring` (about 117 MB), any **x8** (vendor: unreliable in the browser). Thick and MAXIM are deferred (backlog SR-090, SR-091), not rejected; the registry is built so each is one entry plus one copy rule. |
| PL-02 | **Weights are self-hosted.** `scripts/copy-models.mjs` copies `node_modules/@upscalerjs/<pkg>/models/x<n>/` to `public/models/<pkg>/x<n>/` before `dev` and `build`. Vite copies `public/` into `dist/`. The model definition gets an explicit `path`, so the app never contacts jsDelivr. `public/models/` is gitignored (weights come from the pinned npm packages, not from git). |
| PL-03 | **How it works** and **Resources** are **separate static HTML pages** in a Vite multi-page build (`how-it-works.html`, `resources.html` next to `index.html`). They work without JavaScript, are linked from the header of every page, and load no tfjs. |
| PL-04 | **Sample photos (provisional, pending licence check SR-005):** two scikit-image 0.26 data images, first choice `coffee.png` and `chelsea.png`, fallback `astronaut.png` (NASA). Research analyst confirms the licence from scikit-image's own documentation, or swaps. Committed as originals in `samples/` and as small "try it" versions (longest side 128 px) in `public/samples/`. |
| PL-05 | **Dev tool versions:** `@playwright/test` pinned to **1.63.0**, which matches the preinstalled Chromium (revision 1243 in `/opt/pw-browsers`), so no `playwright install` and no `executablePath` hack locally. `vite`, `typescript`, `vitest`, `@axe-core/playwright` take the current latest at install time with `--save-exact`; the frontend engineer records the installed versions in `docs/decisions.md` through the Handoff (project-lead approves by this plan). |
| PL-06 | **Upload limits:** 20 MB file size, 25 megapixels decoded, types sniffed from magic bytes (PNG, JPEG, WebP, GIF), SVG always rejected (verified example `knowledge/frontend-engineer/examples/upload-validation/`). Per-model `maxInputEdge` caps (registry) reject inputs that would be too slow, with a "try a smaller scale" message. |
| PL-07 | **Normal-mode comparison** is bicubic baseline (left/"Before") vs AI (right/"After"), both at output size. This puts the lab's baseline (L1) in every run, not only in Test mode. |
| PL-08 | **Unit tests live with their module owner** (`tests/unit/<module>.test.ts`); QA owns all e2e, fixtures and Playwright config and reviews every unit test. |

Earlier user decisions this plan implements unchanged: tfjs 4.11.0 pin, static HF Space, Option A, BlueOak-1.0.0, "identical (no error)", 64 px honesty threshold, Node 22.

## 2. Phases at a glance

| Phase | Runs IN PARALLEL | Waits for | Exit check (orchestrator) |
|---|---|---|---|
| **P1 Foundations** | frontend-engineer (scaffold + upload/export libs), cv-ml-engineer (registry, metrics, bicubic, test-mode math), browser-performance-engineer (worker, client, copy-models), ux-ui-designer (wireframes + copy deck), research-analyst (sample licences + samples + notices), technical-writer (How it works + Resources pages), qa-test-engineer (Playwright config, fixtures, e2e specs against the contract in §5), devops-release-engineer (CI + deploy workflows, Space card), security-privacy-reviewer (CSP + threat checklist), accessibility-compat-tester (a11y checklist + axe spec) | this plan only (all interfaces are in §4 and §5) | every P1 report in; `npm ci && npm run typecheck && npm test` passes |
| **P2 Integration** | frontend-engineer (UI: `index.html`, `src/main.ts`, `src/ui/*`, CSS), technical-writer (README), cv-ml-engineer + browser-performance-engineer (on call: fix issues the FE reports against their modules, their files only) | P1 done; UX copy deck (`docs/design/copy.md`) and SP CSP (`docs/security/csp.md`) especially | `npm run build` passes; app runs in `npm run preview` |
| **P3 Local proof** | qa-test-engineer (full local proof, §7), accessibility-compat-tester (axe + keyboard run), browser-performance-engineer (timing + tensor-leak check on the real build, `docs/perf.md`) | P2 build green | all e2e + a11y specs green, perf note written |
| **P4 Peer review + fix** | all review pairs in §6 at once; then owners fix their own files in parallel; reviewers re-check only failed items | P3 green | three gates pass: QA, Security, Accessibility |
| **P5 Final** | technical-writer (README final + `docs/build-report.md`), project-lead (traceability + sign-off), then orchestrator commits and pushes to `main` | P4 gates | traceability rows ✅ (except deploy rows, ⏸ postponed by user) |

Dependency notes:
- P1 is wide on purpose: every module is built against the interfaces in §4, so no P1 expert waits for another.
- In P2 only the frontend engineer writes app UI. CV and BP edit **only their own files** if FE reports a defect (FE writes the defect into its report; orchestrator routes it).
- If a P1 interface has to change, the owner writes the change into its report; the orchestrator sends it to every consumer listed in §4 before P2 starts. Nobody changes another owner's file.

## 3. File ownership (one owner per path)

| Path | Owner | Notes |
|---|---|---|
| `package.json`, `package-lock.json` | **frontend-engineer** | Only owner. Others request scripts/devDeps in their Handoff; FE adds them. All scripts in §7 are created in P1. |
| `vite.config.ts`, `tsconfig.json`, `tsconfig.worker.json`, `tsconfig.node.json` | frontend-engineer | Multi-page inputs: `index.html`, `how-it-works.html`, `resources.html`. `base: './'`, `worker.format: 'es'`. |
| `.gitignore` | frontend-engineer | Add `public/models/`, `test-results/`, `playwright-report/`, `coverage/`. |
| `index.html`, `src/main.ts`, `src/ui/**`, `src/styles/**` | frontend-engineer | `src/styles/base.css` is also used by the two static pages. |
| `src/lib/upload.ts`, `src/lib/export.ts`, `src/lib/format.ts` | frontend-engineer | |
| `tests/unit/upload.test.ts`, `tests/unit/export.test.ts`, `tests/unit/format.test.ts` | frontend-engineer | |
| `src/lib/image.ts` (shared `RGBAImage` type) | cv-ml-engineer | Everyone imports it; only CV edits it. |
| `src/enhance/registry.ts`, `src/enhance/definitions.ts` | cv-ml-engineer | `definitions.ts` is worker-only (imports the `@upscalerjs/*` model definitions). |
| `src/lib/metrics.ts`, `src/lib/bicubic.ts`, `src/lib/testMode.ts` | cv-ml-engineer | |
| `tests/unit/metrics.test.ts`, `tests/unit/bicubic.test.ts`, `tests/unit/testMode.test.ts`, `tests/unit/registry.test.ts`, `tests/fixtures/golden/**` | cv-ml-engineer | Golden JSON from cv2 / skimage in the venv. |
| `src/enhance/messages.ts`, `src/enhance/enhance.worker.ts`, `src/enhance/client.ts` | browser-performance-engineer | |
| `scripts/copy-models.mjs` | browser-performance-engineer | |
| `tests/unit/messages.test.ts`, `tests/unit/client.test.ts` | browser-performance-engineer | client tested with a fake Worker. |
| `docs/perf.md` | browser-performance-engineer | P3. |
| `docs/design/wireframes.md`, `docs/design/copy.md` | ux-ui-designer | `copy.md` is the single source of every UI string. |
| `samples/**`, `public/samples/**`, `scripts/make-samples.py`, `docs/assets-sources.md`, `THIRD_PARTY_NOTICES.md` | research-analyst | |
| `how-it-works.html`, `resources.html`, `README.md`, `docs/build-report.md` | technical-writer | Pages use `src/styles/base.css` and the header markup in §5.3. |
| `playwright.config.ts`, `tests/e2e/**`, `tests/fixtures/*.png|*.svg` (generated), `scripts/make-fixtures.mjs`, `docs/qa/test-results.md` | qa-test-engineer | |
| `tests/a11y/**`, `docs/qa/a11y-checklist.md`, `docs/qa/a11y-results.md` | accessibility-compat-tester | |
| `docs/security/csp.md`, `docs/security/review-v0.1.md` | security-privacy-reviewer | Read-only on code; writes only these docs. |
| `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `space/README.md` | devops-release-engineer | `space/README.md` = Space card with front-matter, uploaded next to `dist/`. |
| `docs/plan.md`, `docs/backlog.md`, `docs/traceability.md`, `docs/decisions.md`, `docs/status.md` | project-lead | Others propose rows in their Handoff. |
| `docs/handoff-log.md` | orchestrator | One line per handoff (from, to, task, files); input for `docs/build-report.md`. |

`vitest` config: inside `vite.config.ts` (`test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' }`), owned by FE.

## 4. TypeScript interfaces between modules

These are contracts. Owners implement them exactly; consumers code against them in parallel. Any change goes through the orchestrator (see §2).

### 4.1 Shared image type: `src/lib/image.ts` (cv-ml-engineer)

```ts
/** RGBA, 8 bits per channel, row-major, data.length === width * height * 4. */
export interface RGBAImage {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}
export function makeImage(width: number, height: number, data?: Uint8ClampedArray): RGBAImage; // validates length
export function longestSide(img: { width: number; height: number }): number;
```

### 4.2 Model registry: `src/enhance/registry.ts` (cv-ml-engineer)

Main-thread safe: **no** import of tfjs, upscaler or `@upscalerjs/*` here.

```ts
export type Scale = 2 | 3 | 4;
export type Quality = 'fast' | 'balanced';            // fast = esrgan-slim, balanced = esrgan-medium
export type ModelPackage = 'esrgan-slim' | 'esrgan-medium';
export type ModelId = `${ModelPackage}-x${Scale}`;    // e.g. 'esrgan-slim-x4'

export interface ModelEntry {
  readonly id: ModelId;
  readonly pkg: ModelPackage;
  readonly scale: Scale;
  readonly quality: Quality;
  readonly label: string;            // e.g. 'Fast (ESRGAN slim)'; final wording from docs/design/copy.md
  readonly modelPath: string;        // relative to the app base: 'models/esrgan-slim/x4/model.json'
  readonly downloadBytes: number;    // model.json + shards, measured from node_modules
  readonly patchSize: number;        // 64 for every model
  readonly padding: number;          // 4 (PADDING); was default 2, changed 2026-12-07 (decisions.md: seams)
  readonly maxInputEdge: number;     // longest input side: slim 1024, medium 768 (provisional, decisions.md 2026-12-07)
}

export const SCALES: readonly Scale[];          // [2, 3, 4]
export const QUALITIES: readonly Quality[];     // ['fast', 'balanced']
export const MODELS: readonly ModelEntry[];     // exactly 6 entries (PL-01)
export function getModel(id: ModelId): ModelEntry;              // throws on unknown id
export function modelFor(quality: Quality, scale: Scale): ModelEntry;
export function resolveModelUrl(entry: ModelEntry, baseURI: string): string; // new URL(entry.modelPath, baseURI).href
```

### 4.3 Model definitions (worker only): `src/enhance/definitions.ts` (cv-ml-engineer)

```ts
import type { ModelId } from './registry';
import type { ModelDefinition } from '@upscalerjs/core';   // or the type upscaler exports; CV confirms
/** Dynamic import of '@upscalerjs/esrgan-slim/4x' etc. ALWAYS returns a non-empty same-origin `path`:
 *  without modelUrl: './models/<pkg>/x<n>/model.json'; with modelUrl: checked against origin
 *  (default: the worker's origin) and path ending '/models/<pkg>/x<n>/model.json', else throws. */
export function loadModelDefinition(id: ModelId, modelUrl?: string, origin?: string): Promise<ModelDefinition>;
```
The worker builds `new Upscaler({ model: await loadModelDefinition(id, modelUrl) })` and never overrides `path` itself. Changed 2026-12-07 from "definition WITHOUT path" to enforce security rule W-1 (`docs/security/csp.md` §1.5): without a `path`, UpscalerJS 1.0.0 falls back to jsDelivr and then unpkg.

### 4.4 Worker message protocol: `src/enhance/messages.ts` (browser-performance-engineer)

Based on the verified example `knowledge/browser-performance-engineer/examples/worker-protocol/messages.ts`.

```ts
import type { ModelId } from './registry';
export type BackendName = 'webgl' | 'wasm' | 'cpu';

/** Main thread -> worker */
export type ToWorker =
  | { type: 'load'; modelId: ModelId; modelUrl: string /* absolute, from resolveModelUrl */;
      patchSize: number; padding: number }
  | { type: 'enhance'; id: number; modelId: ModelId; width: number; height: number;
      pixels: ArrayBuffer /* RGBA, transferred */ }
  | { type: 'abort'; id: number };

/** Worker -> main thread */
export type FromWorker =
  | { type: 'loaded'; modelId: ModelId; backend: BackendName; cached: boolean;
      loadMs: number; warmupMs: number; baselineTensors: number }
  | { type: 'progress'; id: number; pct: number }                  // 0..1
  | { type: 'done'; id: number; width: number; height: number;
      pixels: ArrayBuffer /* RGBA, transferred */; enhanceMs: number; numTensors: number }
  | { type: 'aborted'; id: number; numTensors: number }
  | { type: 'error'; id?: number; code: WorkerErrorCode; message: string };

export type WorkerErrorCode = 'load-failed' | 'enhance-failed' | 'out-of-memory' | 'bad-request';
export function assertNever(x: never): never;
```

Worker rules (from the verified perf examples): backend `webgl`, fall back to `cpu` when `setBackend` **resolves false or throws**; keep at most **one** loaded model (switching disposes the old one); `cached: true` and `loadMs: 0` when the requested model is already loaded; warm up with one real dummy upscale at the entry's `patchSize` (time it as `warmupMs`, not in `enhanceMs`); yield a macrotask between patches so `abort` is seen; `upscale(..., { output: 'tensor' })` + `await t.data()` inside the `enhanceMs` span; dispose every tensor; post `aborted` from `finally`; `numTensors` after a job must equal `baselineTensors`.

### 4.5 Enhance client (main thread): `src/enhance/client.ts` (browser-performance-engineer)

```ts
import type { RGBAImage } from '../lib/image';
import type { ModelId } from './registry';
import type { BackendName, WorkerErrorCode } from './messages';

export interface EnhanceTimings {          // THE timing fields (Option A); UI shows load and enhance separately
  loadMs: number;        // model fetch + parse; 0 when cached
  warmupMs: number;      // first-use shader compile; 0 when cached
  enhanceMs: number;     // upscale + pixel readback only
  modelCached: boolean;  // true when the model was already loaded in the worker
  modelBytes: number;    // ModelEntry.downloadBytes (UI: "downloaded 2.7 MB" vs "cached")
  backend: BackendName;
}
export interface EnhanceOutput { image: RGBAImage; timings: EnhanceTimings; }
export interface EnhanceJob { readonly promise: Promise<EnhanceOutput>; cancel(): void; }

export class EnhanceCancelledError extends Error { readonly name: 'EnhanceCancelledError'; }
export class EnhanceError extends Error { readonly code: WorkerErrorCode; }

export class EnhanceClient {
  constructor(createWorker?: () => Worker);   // default: new Worker(new URL('./enhance.worker.ts', import.meta.url), { type: 'module' })
  /** Loads the model if needed (resolves URL with document.baseURI), then enhances. Copies the input pixels before transfer. */
  enhance(input: RGBAImage, modelId: ModelId, onProgress: (pct: number) => void,
          onPhase?: (phase: 'loading-model' | 'enhancing') => void): EnhanceJob;
  dispose(): void;                            // terminates the worker
}
```

### 4.6 Bicubic, metrics, Test mode: `src/lib/bicubic.ts`, `src/lib/metrics.ts`, `src/lib/testMode.ts` (cv-ml-engineer)

From the verified examples `knowledge/cv-ml-engineer/examples/psnr-ssim-typescript-matches-cv2.md` and `bicubic-degrade-restore-baseline.md`.

```ts
// bicubic.ts: OpenCV INTER_CUBIC rules (half-pixel centres, A = -0.75, clamped edges, no antialias)
export function resizeBicubic(src: RGBAImage, outW: number, outH: number): RGBAImage;
export function upscaleBicubic(src: RGBAImage, scale: number): RGBAImage;     // normal-mode baseline
export function degradeThenRestore(truth: RGBAImage, scale: number): { small: RGBAImage; restored: RGBAImage };

// metrics.ts: cv2.PSNR convention: R, G, B, alpha ignored, MAX 255, no Y conversion, no border crop
export interface PsnrResult { psnr: number; mse: number; }   // identical -> mse 0, psnr 361.20 (OpenCV value)
export function mseRGB(truth: RGBAImage, test: RGBAImage): number;   // throws on size mismatch
export function psnr(truth: RGBAImage, test: RGBAImage, R?: number): PsnrResult;
export function ssim(truth: RGBAImage, test: RGBAImage, R?: number): number;  // skimage Wang et al. settings
export function formatPsnr(r: PsnrResult): string;   // mse === 0 -> 'identical (no error)'; else '31.42 dB' (2 decimals)
export function formatSsim(v: number): string;       // 4 decimals

// testMode.ts
export const TEST_MODE_MAX_EDGE = 256;                // truth is centre-cropped to at most this, keeps Test mode fast
export function cropToMultiple(img: RGBAImage, scale: number, maxEdge?: number): RGBAImage; // centre crop, w,h % scale === 0
export interface TestCase { truth: RGBAImage; small: RGBAImage; bicubic: RGBAImage; scale: Scale; }
export function prepareTestCase(upload: RGBAImage, scale: Scale): TestCase;
export interface TestRow { method: 'bicubic' | ModelId; label: string; psnr: PsnrResult; ssim: number; enhanceMs: number | null; }
export function scoreTestCase(tc: TestCase, model: { id: ModelId; label: string; image: RGBAImage; enhanceMs: number }): TestRow[]; // bicubic row first, always present
export function rowsToCsv(rows: TestRow[]): string;   // keeps numeric 361.20 for identical (decision 2026-12-04)
```
Test mode flow (FE wires it): `prepareTestCase(upload, scale)` → `client.enhance(tc.small, modelId, ...)` → `scoreTestCase(tc, ...)` → table. The model and the bicubic baseline start from the same `small` pixels.

### 4.7 Upload, honesty rule, export, formatting (frontend-engineer)

From the verified examples `knowledge/frontend-engineer/examples/upload-validation/` and `export-download/`.

```ts
// src/lib/upload.ts
export type ImageMime = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';
export const LIMITS: { readonly maxBytes: 20_971_520; readonly maxPixels: 25_000_000; readonly headBytes: 512 };
export type RejectReason = 'empty' | 'too-large' | 'svg' | 'unsupported-type' | 'too-many-pixels' | 'decode-failed';
export type Verdict = { ok: true; type: ImageMime } | { ok: false; reason: RejectReason };
export function sniffImageType(head: Uint8Array): ImageMime | null;
export function checkBytes(size: number, head: Uint8Array, declaredType: string): Verdict;
export function checkPixels(width: number, height: number): boolean;
export function validateFile(file: Blob): Promise<Verdict>;
export type DecodeResult = { ok: true; image: RGBAImage; name: string } | { ok: false; reason: RejectReason };
export function decodeUpload(file: File): Promise<DecodeResult>;   // validate -> createImageBitmap(imageOrientation 'from-image') -> checkPixels -> RGBA
export const HONESTY_MIN_EDGE = 64;
export function needsHonestyWarning(img: { width: number; height: number }): boolean; // longestSide < 64

// src/lib/export.ts
export type ExportFormat = 'png' | 'jpeg' | 'webp';
export function exportFileName(originalName: string, scale: number, mime: string): string; // 'cat_enhanced_4x.png'
export function imageToCanvas(img: RGBAImage): HTMLCanvasElement;
export interface EncodeResult { blob: Blob; fileName: string; fellBack: boolean }
export function encodeForExport(canvas: HTMLCanvasElement, format: ExportFormat, quality: number,
                                originalName: string, scale: number): Promise<EncodeResult>;
export function triggerDownload(blob: Blob, fileName: string): void;

// src/lib/format.ts
export function formatMs(ms: number): string;      // < 1000 -> '840 ms'; else '2.4 s' (1 decimal)
export function formatBytes(bytes: number): string; // '2.7 MB'
```

## 5. UI contract (for QA and accessibility specs written in P1)

### 5.1 Accessible names and test ids in `index.html`
Wording comes from `docs/design/copy.md`; if UX changes a visible name, UX lists it in its report and the orchestrator forwards it to QA and AC.

| Element | Locator QA/AC use |
|---|---|
| File input | `getByLabel('Choose image')` (`input[type=file]`, `accept="image/png,image/jpeg,image/webp,image/gif"`) |
| Sample buttons | `getByTestId('sample-1')`, `getByTestId('sample-2')` |
| Scale | radio group, name "Scale"; radios "2×", "3×", "4×" (`getByRole('radio', { name: '4×' })`) |
| Quality | radio group, name "Quality"; radios "Fast", "Balanced" |
| Test mode | `getByRole('checkbox', { name: /Test mode/ })` |
| Enhance / Cancel | `getByRole('button', { name: 'Enhance' })`, `getByRole('button', { name: 'Cancel' })` |
| Progress | `getByRole('progressbar', { name: /progress/i })` |
| Status line | `#sr-status` (`role="status"`, `aria-live="polite"`) |
| Error slot | `#sr-error` (`role="alert"`), test id `upload-error` |
| Honesty warning | `getByTestId('honesty-warning')` (present only when longest side < 64 px) |
| Timings | `getByTestId('time-load')`, `getByTestId('time-enhance')` (text like "Model load: 31 ms" / "Model load: 0 ms (cached)", "Enhance: 2.4 s") |
| Compare slider | `getByRole('slider', { name: 'Comparison divider' })`, keyboard ←/→/Home/End |
| Result size | `getByTestId('result-size')` text "W × H px" |
| Metrics table | `getByTestId('metrics-table')`; rows `tr[data-method="bicubic"]`, `tr[data-method="model"]` |
| Export | `getByRole('combobox', { name: 'Format' })` (PNG/JPEG/WebP), `getByRole('button', { name: 'Download' })` |
| Nav links | `getByRole('link', { name: 'How it works' })`, `getByRole('link', { name: 'Resources' })` |

### 5.2 Content Security Policy
Defined by security-privacy-reviewer in `docs/security/csp.md` (P1), applied by FE as a `<meta http-equiv="Content-Security-Policy">` in all three HTML pages (P2). Starting point: `default-src 'self'; script-src 'self'; worker-src 'self' blob:; connect-src 'self'; img-src 'self' blob: data:; style-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'`. `connect-src 'self'` is possible only because of PL-02. SP and FE must agree how it is handled in `vite dev` (HMR) vs the build.

### 5.3 Shared header (all three pages)
```html
<header class="site-header">
  <a class="brand" href="./index.html">SuperResolution</a>
  <nav aria-label="Main"><a href="./index.html">Enhance</a> <a href="./how-it-works.html">How it works</a> <a href="./resources.html">Resources</a></nav>
  <p class="privacy">Your image never leaves your device. Enhancement runs in this browser.</p>
</header>
```
Current page link gets `aria-current="page"`. Relative links (`./`) so the pages work under the Space sub-path.

## 6. Peer review pairs (P4, all in parallel)

Every output has at least one reviewer. Reviewers write findings in their report (severity, file, line, fix); owners fix their own files.

| Output (owner) | Reviewer(s) | What they check |
|---|---|---|
| Registry, definitions, metrics, bicubic, testMode (CV) | qa-test-engineer; browser-performance-engineer | Golden values (38.9226 dB case, 361.20 identical, ≤ 0.02 dB parity with cv2.PSNR), alpha ignored, size mismatch throws; registry fields match what the worker needs; no tfjs import in `registry.ts` |
| Worker, messages, client, copy-models (BP) | cv-ml-engineer; security-privacy-reviewer | Correct `upscale()` options and model path, dispose/leak (numTensors back to baseline), abort; only `self` origin contacted, no blob/eval surprises |
| UI, upload/export libs, config, package.json (FE) | ux-ui-designer; security-privacy-reviewer; qa-test-engineer | Matches wireframes and copy deck; no `innerHTML` with user data, magic-byte validation, CSP present, object URLs revoked; scripts match §7; tfjs only in the lazy/worker chunk |
| Wireframes + copy deck (UX) | frontend-engineer; accessibility-compat-tester | Buildable; every state has copy; a11y of the design (labels, focus, contrast tokens) |
| Samples, assets-sources, THIRD_PARTY_NOTICES (RA) | security-privacy-reviewer; technical-writer | Licence evidence cited from scikit-image docs; notices complete (incl. BlueOak `graceful-fs`); attribution text correct |
| How it works, Resources, README, build report (TW) | research-analyst (facts, every link official and live in the doc's own words); ux-ui-designer (plain language); devops-release-engineer (README deploy steps); project-lead (scope) | Resources lists: GitHub repo, CourseLabs CV-20 + catalog link, UpscalerJS, TF.js, ESRGAN/MAXIM sources, OpenCV PSNR, scikit-image, Vite, Playwright, HF static Spaces, WCAG 2.2 |
| Playwright config, fixtures, e2e specs (QA) | accessibility-compat-tester; frontend-engineer | Selectors match §5.1, tests assert content (not just presence), `--trace off`, no sleeps |
| a11y checklist + axe spec (AC) | qa-test-engineer | Runs in the same Playwright setup, deterministic |
| CSP + threat checklist, security review (SP) | frontend-engineer; devops-release-engineer | CSP works with the built app and the Space |
| CI + deploy workflows, Space card (DO) | security-privacy-reviewer; qa-test-engineer | Least-privilege permissions, `HF_TOKEN` only in deploy, Node 22 (not 20 as in the examples), steps match local commands, deploy cannot run without the secret and a manual trigger |
| perf note (BP, P3) | cv-ml-engineer | Numbers labelled SwiftShader/headless, not budgets |
| Plan, backlog, traceability (PL) | qa-test-engineer (criteria testable); technical-writer (traceability doc column) | Done in P4 on the final state |

### Gates (P4 exit)
- **QA gate** (qa-test-engineer): `npm test` and `npm run e2e` all green from a clean `npm ci`; results in `docs/qa/test-results.md`.
- **Security gate** (security-privacy-reviewer): `docs/security/review-v0.1.md` has no open High/Critical; e2e proves no request leaves 127.0.0.1; licences of deps, weights and samples recorded.
- **Accessibility gate** (accessibility-compat-tester): axe on all three pages with 0 serious/critical; slider and controls usable by keyboard; results in `docs/qa/a11y-results.md`.

## 7. Local proof (exact commands; QA runs them in P3, orchestrator repeats in P5)

Scripts FE creates in `package.json` in P1:
```json
"models:copy": "node scripts/copy-models.mjs",
"predev": "npm run models:copy",
"dev": "vite",
"typecheck": "tsc --noEmit -p tsconfig.json && tsc --noEmit -p tsconfig.worker.json",
"prebuild": "npm run models:copy",
"build": "npm run typecheck && vite build",
"preview": "vite preview --host 127.0.0.1 --port 4173 --strictPort",
"test": "vitest run",
"e2e": "playwright test --trace off"
```
`playwright.config.ts` (QA): `webServer: { command: 'npm run preview', url: 'http://127.0.0.1:4173/', reuseExistingServer: true }`, `use.baseURL`, project Chromium only, `trace: 'off'`, test timeout 180 s (software WebGL is slow), `workers: 1`.

Commands:
```bash
cd /home/user/SuperResolution
node -v                       # v22.x
npm ci
npm ls @tensorflow/tfjs       # single 4.11.0
npm run typecheck
npm test                      # vitest unit tests
npm run build                 # copies 6 models into public/models, tsc, vite build -> dist/
ls dist/models/esrgan-slim/x2 dist/models/esrgan-medium/x4   # weights present
npm run e2e                   # starts `vite preview` on 127.0.0.1:4173, Playwright Chromium, --trace off
```
Optional manual look: `npm run preview` then open `http://127.0.0.1:4173/`.

E2E specs QA must have green (sample images from `public/samples/`, generated fixtures from `tests/fixtures/`):
1. `enhance-sample.spec.ts`: sample 1, Fast, 2×: result size = 2 × input, `time-load` and `time-enhance` both visible with numbers; second run shows "cached".
2. `enhance-sample.spec.ts`: sample 2 via file upload, Balanced, 2×: done, slider works by keyboard.
3. `test-mode.spec.ts`: sample 1, Test mode, 2×: metrics table has bicubic + model rows with "dB" values; an identical-image case (QA fixture route or 1×1 flat image through `scoreTestCase` covered in unit) shows "identical (no error)" where reachable in UI.
4. `honesty-warning.spec.ts`: generated 48×40 PNG shows the warning; a 128 px sample does not.
5. `upload-reject.spec.ts`: SVG renamed `evil.png` and a zero-byte file are rejected with the copy-deck message.
6. `export.spec.ts`: PNG and JPEG downloads: `<stem>_enhanced_2x.<ext>`, magic bytes match, PNG IHDR size = result size.
7. `cancel.spec.ts`: Cancel during enhance shows the cancelled state; a new enhance still works.
8. `pages.spec.ts`: "How it works" and "Resources" open from the header; Resources contains the GitHub repo link and the CourseLabs catalog link.
9. `offline.spec.ts` (or a fixture in every spec): every request host is `127.0.0.1:4173`.

Keep e2e images small (samples are 128 px long side) so software WebGL finishes in time.

## 8. README and deploy steps

- **Owner of README (incl. deploy steps): technical-writer.** Sections: what it is, privacy, run locally (§7 commands), how to use, Test mode and the PSNR convention, limits and honesty note, models shipped and why (PL-01), deploy steps, credits/licences, links to How it works and Resources.
- **Deploy steps content comes from devops-release-engineer** (`.github/workflows/deploy.yml`, `space/README.md`); DO reviews that section. Deploy is **postponed by the user**: the workflow is `workflow_dispatch` only, refuses to run without `HF_TOKEN`, and never creates the Space by itself. README states the user's two manual steps: create the Space `Digitalbuilder2026/superresolution` (SDK static) and add the `HF_TOKEN` repo secret; then run the workflow.

## 9. Risks (not hidden)

| Risk | Mitigation |
|---|---|
| Software WebGL (SwiftShader) makes e2e slow | 128 px samples, 2× in e2e, `workers: 1`, 180 s timeout; numbers in `docs/perf.md` labelled "not a benchmark" |
| tfjs/upscaler in a module worker under Vite build | BP's verified worker example; P2 `npm run build` + P3 e2e prove it |
| CSP meta breaks Vite dev (inline HMR) | SP + FE decide in P1/P2 (e.g. inject CSP only in build via `transformIndexHtml`) |
| Blurred photos: ESRGAN upscales but does not deblur like MAXIM | Copy says so; MAXIM deferred (SR-091); confirmation asked from the user in the project-lead report of 2026-12-04 |
| Sample licences | RA verifies from scikit-image docs before anything is committed; fallback astronaut (NASA public domain) |
| Deploy untested | Postponed by user; workflow + README ready; smoke-test step written for later |
