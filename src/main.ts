// App bootstrap and wiring (SR-041). Enhancement goes through EnhanceClient only: tfjs and upscaler live in
// the worker chunk and are never imported on the main thread.
import { EnhanceCancelledError, EnhanceClient, EnhanceError, type EnhanceJob } from './enhance/client';
import { getModel, modelFor, type ModelId, type Quality, type Scale } from './enhance/registry';
import { BicubicClient, type BicubicJob } from './enhance/bicubicClient';
import { upscaleBicubic } from './lib/bicubic';
import { downscaleToEdge } from './lib/downscale';
import { formatBytes } from './lib/format';
import type { RGBAImage } from './lib/image';
import { prepareTestCase, scoreTestCase, type TestCase } from './lib/testMode';
import { decodeUpload, needsHonestyWarning, type RejectReason } from './lib/upload';
import { QUALITY_LABEL, TEXT, enhanceError, uploadError, type ErrorText } from './ui/copy';
import { byId, cloneTemplate, qs } from './ui/dom';
import { renderResult, type ResultView } from './ui/result';

const SAMPLES: Record<'sample-1' | 'sample-2', string> = {
  'sample-1': 'chelsea-128.png',
  'sample-2': 'coffee-128.png',
};
const BIG_JOB_PIXELS = 100_000;

interface Loaded {
  image: RGBAImage;
  name: string;
}

const el = {
  dropzone: byId('dropzone'),
  dzHeading: byId('dz-heading'),
  dzNote: byId('dz-drag-note'),
  fileInput: byId<HTMLInputElement>('file-input'),
  loaded: byId('loaded'),
  thumb: byId<HTMLCanvasElement>('thumb'),
  loadedName: byId('loaded-name'),
  replace: byId<HTMLButtonElement>('replace'),
  testMode: byId<HTMLInputElement>('test-mode'),
  honestySlot: byId('honesty-slot'),
  enhance: byId<HTMLButtonElement>('enhance'),
  enhanceHint: byId('enhance-hint'),
  cancel: byId<HTMLButtonElement>('cancel'),
  progressPanel: byId('progress-panel'),
  progressLabel: byId('progress-label'),
  progress: byId<HTMLProgressElement>('progress'),
  bigJob: byId('big-job'),
  error: byId('sr-error'),
  status: byId('sr-status'),
  resultArea: byId('result-area'),
};

let loaded: Loaded | null = null;
let busy = false;
let job: EnhanceJob | null = null;
let runToken = 0;
let client: EnhanceClient | null = null;
let bicubic: BicubicClient | null = null;
let lastModel: ModelId | null = null;
let resultView: ResultView | null = null;

const setStatus = (text: string): void => {
  el.status.textContent = text;
};

function selectedScale(): Scale {
  const v = document.querySelector<HTMLInputElement>('input[name="scale"]:checked')?.value;
  return v === '3' ? 3 : v === '4' ? 4 : 2;
}
function selectedQuality(): Quality {
  return document.querySelector<HTMLInputElement>('input[name="quality"]:checked')?.value === 'balanced' ? 'balanced' : 'fast';
}

// ---- Errors -------------------------------------------------------------------------------------

interface ErrorOptions {
  upload?: boolean;
  detail?: string;
  retry?: boolean;
  smallerScale?: boolean;
}

function clearError(): void {
  el.error.replaceChildren();
  el.error.removeAttribute('data-testid');
}

function showError(text: ErrorText, opts: ErrorOptions = {}): void {
  clearError();
  if (opts.upload) el.error.setAttribute('data-testid', 'upload-error');
  const card = document.createElement('div');
  card.className = 'notice error';
  const heading = document.createElement('p');
  heading.className = 'error-heading';
  heading.tabIndex = -1;
  heading.textContent = text.heading;
  const body = document.createElement('p');
  body.textContent = text.body;
  card.append(heading, body);
  if (opts.detail) {
    const detail = document.createElement('p');
    detail.className = 'help';
    detail.textContent = opts.detail; // worker message: textContent only
    card.append(detail);
  }
  const actions = document.createElement('div');
  actions.className = 'notice-actions';
  const addAction = (label: string, onClick: () => void): void => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'button secondary';
    b.textContent = label;
    b.addEventListener('click', onClick);
    actions.append(b);
  };
  if (opts.retry) addAction(TEXT.tryAgain, () => void runEnhance());
  if (opts.smallerScale && selectedScale() > 2) {
    addAction(TEXT.smallerScale, () => {
      const next = selectedScale() - 1;
      const radio = document.querySelector<HTMLInputElement>(`input[name="scale"][value="${next}"]`);
      if (radio) radio.checked = true;
      clearError();
      radio?.focus();
    });
  }
  if (actions.childElementCount > 0) card.append(actions);
  el.error.append(card);
  heading.focus();
}

// ---- Loaded image state --------------------------------------------------------------------------

function honestyNode(testid: string): HTMLElement {
  const box = qs<HTMLElement>(cloneTemplate('honesty-template'), '.notice');
  box.dataset.testid = testid;
  return box;
}

function refreshEnhanceState(): void {
  const ready = loaded !== null && !busy;
  el.enhance.disabled = !ready;
  el.enhanceHint.hidden = loaded !== null;
  const ids = [];
  if (loaded === null) ids.push('enhance-hint');
  if (el.honestySlot.firstElementChild) ids.push('honesty-box');
  if (ids.length) el.enhance.setAttribute('aria-describedby', ids.join(' '));
  else el.enhance.removeAttribute('aria-describedby');
}

function resetResult(): void {
  resultView?.destroy();
  resultView = null;
  el.resultArea.replaceChildren();
  el.resultArea.setAttribute('aria-busy', 'false');
}

function setBusy(on: boolean): void {
  busy = on;
  el.cancel.hidden = !on;
  el.progressPanel.hidden = !on;
  el.resultArea.setAttribute('aria-busy', String(on));
  refreshEnhanceState();
}

function drawThumb(img: RGBAImage): void {
  const full = document.createElement('canvas');
  full.width = img.width;
  full.height = img.height;
  full.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0);
  const size = 96;
  el.thumb.width = size;
  el.thumb.height = size;
  const ctx = el.thumb.getContext('2d');
  if (!ctx) return;
  const k = Math.min(size / img.width, size / img.height);
  const w = Math.max(1, Math.round(img.width * k));
  const h = Math.max(1, Math.round(img.height * k));
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(full, Math.round((size - w) / 2), Math.round((size - h) / 2), w, h);
}

/** Back to the empty state (S0), dropping the previous image, result and any running job. */
function resetAll(): void {
  runToken++;
  job?.cancel();
  job = null;
  loaded = null;
  setBusy(false);
  resetResult();
  el.loaded.hidden = true;
  el.honestySlot.replaceChildren();
  refreshEnhanceState();
}

async function loadFile(file: File, isSample: boolean): Promise<void> {
  resetAll();
  clearError();
  const result = await decodeUpload(file);
  if (!result.ok) {
    showUploadRejection(result.reason, file);
    return;
  }
  loaded = { image: result.image, name: result.name };
  drawThumb(result.image);
  el.loadedName.textContent = TEXT.loaded(result.name, result.image.width, result.image.height);
  el.loaded.hidden = false;
  if (needsHonestyWarning(result.image)) {
    const box = honestyNode('honesty-warning');
    box.id = 'honesty-box';
    el.honestySlot.replaceChildren(box);
  }
  refreshEnhanceState();
  setStatus(isSample ? TEXT.statusSample(result.image.width, result.image.height) : TEXT.statusLoaded(result.image.width, result.image.height));
}

function showUploadRejection(reason: RejectReason, file?: File): void {
  showError(uploadError(reason, { bytes: file?.size }), { upload: true });
}

async function loadSample(id: keyof typeof SAMPLES): Promise<void> {
  const fileName = SAMPLES[id];
  try {
    const res = await fetch(new URL(`samples/${fileName}`, document.baseURI));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    await loadFile(new File([blob], fileName, { type: blob.type || 'image/png' }), true);
  } catch {
    resetAll();
    showUploadRejection('decode-failed');
  }
}

// ---- Enhance --------------------------------------------------------------------------------------

const nextTick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

async function runEnhance(): Promise<void> {
  if (!loaded || busy) return;
  clearError();
  resetResult();
  const source = loaded;
  const scale = selectedScale();
  const quality = selectedQuality();
  const qualityLabel = QUALITY_LABEL[quality];
  const testMode = el.testMode.checked;
  const entry = modelFor(quality, scale);
  const token = ++runToken;

  if (typeof Worker === 'undefined') {
    showError(TEXT.noWorker);
    return;
  }

  let tc: TestCase | undefined;
  let input = source.image;
  if (testMode) {
    try {
      tc = prepareTestCase(source.image, scale);
    } catch (err: unknown) {
      if (!(err instanceof RangeError)) throw err;
      showError(TEXT.testTooSmall(scale));
      return;
    }
    input = tc.small;
  }

  // Security B6: never post a job above the model's maxInputEdge. Downscale first; the original stays for the thumbnail.
  const fitted = downscaleToEdge(input, entry.maxInputEdge);
  const reduced = fitted !== input;
  const reducedNote = reduced ? TEXT.statusDownscaled(input.width, input.height, fitted.width, fitted.height, entry.maxInputEdge, scale) : '';

  setBusy(true);
  el.cancel.focus(); // U-01: Enhance was just disabled while focused; keep keyboard focus in the busy controls
  el.bigJob.hidden = fitted.width * fitted.height <= BIG_JOB_PIXELS;
  const started = performance.now();
  const cachedGuess = lastModel === entry.id;
  el.progress.removeAttribute('value');
  el.progressLabel.textContent = cachedGuess ? TEXT.loadingFromCache : TEXT.downloadingModel(qualityLabel, formatBytes(getModel(entry.id).downloadBytes));
  el.progress.setAttribute('aria-label', TEXT.progressNameModel);
  if (!cachedGuess) setStatus(TEXT.statusDownloading);

  client ??= new EnhanceClient();
  bicubic ??= new BicubicClient();
  // Before image (Normal mode) in its own worker, in parallel with the enhance. Test mode already has tc.bicubic.
  const beforeJob: BicubicJob | null = tc ? null : bicubic.upscale(fitted, scale);
  const current = client.enhance(
    fitted,
    entry.id,
    (pct) => {
      if (token !== runToken) return;
      const n = Math.round(Math.min(1, Math.max(0, pct)) * 100);
      el.progress.value = n;
      el.progressLabel.textContent = TEXT.enhancingLine(scale, qualityLabel, n);
    },
    (phase) => {
      if (token !== runToken || phase !== 'enhancing') return;
      el.progress.value = 0;
      el.progress.setAttribute('aria-label', TEXT.progressNameEnhance);
      el.progressLabel.textContent = TEXT.enhancingLine(scale, qualityLabel, 0);
      setStatus(`${TEXT.statusEnhancing(scale, qualityLabel)}${reduced ? ` ${reducedNote}` : ''}`);
    },
  );
  job = current;

  try {
    const out = await current.promise;
    if (token !== runToken) {
      beforeJob?.cancel();
      return;
    }
    lastModel = entry.id;
    const before = tc ? tc.bicubic : await beforeJob!.promise.catch(() => upscaleBicubic(fitted, scale));
    // Kenji L1: scoreTestCase compares `out.image` with `tc.truth` and throws on a size mismatch. That cannot happen
    // here because tc.small is at most 256/scale px and every maxInputEdge is above that, so `fitted === input` in Test mode.
    if (tc && reduced) throw new Error('Test mode input was reduced; scores would compare mismatched sizes');
    const rows = tc ? scoreTestCase(tc, { id: entry.id, label: entry.label, image: out.image, enhanceMs: out.timings.enhanceMs }) : undefined;
    if (token !== runToken) return;
    const warning = needsHonestyWarning(source.image) ? honestyNode('honesty-warning-result') : null;
    resultView = renderResult(el.resultArea, {
      before,
      after: out.image,
      original: tc?.truth,
      scale,
      qualityLabel,
      timings: out.timings,
      originalName: source.name,
      testRows: rows,
      honestyWarning: warning,
      note: reduced ? reducedNote : undefined,
      onStatus: setStatus,
      onError: (e) => showError(e),
    });
    setBusy(false);
    job = null;
    const seconds = (performance.now() - started) / 1000;
    setStatus(tc ? TEXT.statusDoneTest : TEXT.statusDone(out.image.width, out.image.height, seconds));
    resultView.heading.focus();
  } catch (err: unknown) {
    beforeJob?.cancel();
    if (token !== runToken) return;
    setBusy(false);
    job = null;
    if (err instanceof EnhanceCancelledError) {
      setStatus(TEXT.statusCancelled);
      el.enhance.focus();
      return;
    }
    if (err instanceof EnhanceError) {
      const text = enhanceError(err.code);
      showError(text, { detail: TEXT.technicalDetails(err.message, err.code), retry: text.retry, smallerScale: text.smallerScale });
    } else {
      const message = err instanceof Error ? err.message : String(err);
      const text = enhanceError('enhance-failed');
      showError(text, { detail: TEXT.technicalDetails(message), retry: true, smallerScale: true });
    }
  }
}

// ---- Input wiring -----------------------------------------------------------------------------------

el.fileInput.addEventListener('change', () => {
  const file = el.fileInput.files?.[0];
  el.fileInput.value = ''; // allow choosing the same file again
  if (file) void loadFile(file, false);
});
el.replace.addEventListener('click', () => el.fileInput.click());
for (const id of Object.keys(SAMPLES) as (keyof typeof SAMPLES)[]) {
  document.querySelector(`[data-testid="${id}"]`)?.addEventListener('click', () => void loadSample(id));
}
el.enhance.addEventListener('click', () => void runEnhance());
el.cancel.addEventListener('click', () => job?.cancel());

// Drop: the whole page is the target; the zone shows the state.
let dragDepth = 0;
const dragHasImage = (ev: DragEvent): boolean => {
  const items = [...(ev.dataTransfer?.items ?? [])];
  if (items.length === 0) return true;
  return items.some((i) => i.kind === 'file' && (i.type === '' || i.type.startsWith('image/')));
};
const setDragState = (state: 'none' | 'valid' | 'invalid'): void => {
  el.dropzone.classList.toggle('dragover', state !== 'none');
  el.dropzone.classList.toggle('invalid', state === 'invalid');
  el.dzHeading.textContent = state === 'valid' ? TEXT.dragValid : TEXT.dropHeading;
  el.dzNote.hidden = state !== 'invalid';
  el.dzNote.textContent = state === 'invalid' ? TEXT.dragInvalid : '';
};
document.addEventListener('dragenter', (ev) => {
  ev.preventDefault();
  dragDepth++;
  setDragState(dragHasImage(ev) ? 'valid' : 'invalid');
});
document.addEventListener('dragover', (ev) => {
  ev.preventDefault();
});
document.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) setDragState('none');
});
document.addEventListener('drop', (ev) => {
  ev.preventDefault();
  dragDepth = 0;
  setDragState('none');
  const file = ev.dataTransfer?.files[0]; // first file only; extras are ignored
  if (file) void loadFile(file, false);
  else {
    resetAll();
    showUploadRejection('unsupported-type');
  }
});

// Paste: first image file; text is ignored silently; text fields keep their own paste.
document.addEventListener('paste', (ev) => {
  const t = ev.target as HTMLElement | null;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  const file = [...(ev.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/') || f.type === '');
  if (!file) return;
  ev.preventDefault();
  void loadFile(file, false);
});

window.addEventListener('pagehide', () => {
  client?.dispose();
  bicubic?.dispose();
});
refreshEnhanceState();
