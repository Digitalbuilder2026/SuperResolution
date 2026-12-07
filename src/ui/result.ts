// Result area: compare stage + slider, view toggles, timings, export panel, Test results table.
// All text from user or worker data goes in through textContent.
import type { EnhanceTimings } from '../enhance/client';
import type { Scale } from '../enhance/registry';
import { encodeForExport, exportFileName, fileStem, imageToCanvas, triggerDownload, type ExportFormat } from '../lib/export';
import { formatBytes, formatMs } from '../lib/format';
import type { RGBAImage } from '../lib/image';
import { formatPsnr, formatSsim } from '../lib/metrics';
import { rowsToCsv, type TestRow } from '../lib/testMode';
import { TEXT, type ErrorText } from './copy';
import { cloneTemplate, drawToCanvas, qs } from './dom';

export interface ResultInput {
  /** Bicubic enlargement at output size (Before). */
  before: RGBAImage;
  /** Model output (After). */
  after: RGBAImage;
  /** Test mode only: the cropped known original. */
  original?: RGBAImage;
  scale: Scale;
  qualityLabel: string;
  timings: EnhanceTimings;
  originalName: string;
  /** Test mode only. */
  testRows?: TestRow[];
  honestyWarning?: Node | null;
  /** Plain sentence shown under the size, e.g. that the input was reduced to fit the model. */
  note?: string;
  onStatus(message: string): void;
  onError(error: ErrorText): void;
}

export interface ResultView {
  heading: HTMLElement;
  destroy(): void;
}

const MIME: Record<ExportFormat, string> = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp' };
const FORMAT_LABEL: Record<ExportFormat, string> = { png: 'PNG', jpeg: 'JPEG', webp: 'WebP' };

export function renderResult(host: HTMLElement, input: ResultInput): ResultView {
  host.replaceChildren(cloneTemplate('result-template'));
  const root = qs<HTMLElement>(host, '.result');
  const stage = qs<HTMLElement>(root, '.stage');
  const before = qs<HTMLCanvasElement>(root, '.layer-before');
  const after = qs<HTMLCanvasElement>(root, '.layer-after');
  const original = qs<HTMLCanvasElement>(root, '.layer-original');
  const divider = qs<HTMLElement>(root, '.divider');
  const scroller = qs<HTMLElement>(root, '.stage-scroll');

  drawToCanvas(before, input.before);
  drawToCanvas(after, input.after);
  before.setAttribute('aria-label', TEXT.altBefore(input.scale));
  after.setAttribute('aria-label', TEXT.altAfter(input.scale, input.qualityLabel));
  qs(root, '.caption-before').textContent = TEXT.captionBefore;
  qs(root, '.caption-after').textContent = TEXT.captionAfter(input.scale);
  if (input.original) {
    drawToCanvas(original, input.original);
    original.setAttribute('aria-label', TEXT.altOriginalCrop(input.original.width, input.original.height));
    original.hidden = false;
    qs<HTMLElement>(root, '[data-view="original"]').hidden = false;
  }

  // Compare slider: value = % of the width that shows Before. Styling only through CSSOM (CSP style-src).
  const setSplit = (n: number): void => {
    const v = Math.min(100, Math.max(0, Math.round(n)));
    stage.style.setProperty('--split', `${v}%`);
    divider.setAttribute('aria-valuenow', String(v));
    divider.setAttribute('aria-valuetext', TEXT.sliderValueText(v));
  };
  const current = (): number => Number(divider.getAttribute('aria-valuenow') ?? '50');
  setSplit(50);

  divider.addEventListener('keydown', (ev) => {
    const step: Record<string, number> = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -25, PageUp: 25 };
    let next: number | undefined;
    if (ev.key === 'Home') next = 0;
    else if (ev.key === 'End') next = 100;
    else if (ev.key in step) next = current() + (step[ev.key] ?? 0);
    if (next === undefined) return;
    ev.preventDefault();
    setSplit(next);
  });
  const fromPointer = (ev: PointerEvent): void => {
    const rect = stage.getBoundingClientRect();
    if (rect.width > 0) setSplit(((ev.clientX - rect.left) / rect.width) * 100);
  };
  let dragging = false;
  stage.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || stage.dataset.view !== 'wipe') return;
    // Zoomed: the stage pans, and the divider moves only when grabbed by the divider itself (A11Y-102).
    if (stage.classList.contains('zoom') && !(ev.target instanceof Element && ev.target.closest('.divider'))) return;
    dragging = true;
    stage.setPointerCapture(ev.pointerId);
    fromPointer(ev);
    divider.focus({ preventScroll: true });
  });
  stage.addEventListener('pointermove', (ev) => {
    if (dragging) fromPointer(ev);
  });
  const stop = (ev: PointerEvent): void => {
    dragging = false;
    if (stage.hasPointerCapture(ev.pointerId)) stage.releasePointerCapture(ev.pointerId);
  };
  stage.addEventListener('pointerup', stop);
  stage.addEventListener('pointercancel', stop);

  // View and zoom toggles.
  const viewButtons = [...root.querySelectorAll<HTMLButtonElement>('button[data-view]')];
  for (const btn of viewButtons) {
    btn.addEventListener('click', () => {
      stage.dataset.view = btn.dataset.view ?? 'wipe';
      for (const other of viewButtons) other.setAttribute('aria-pressed', String(other === btn));
    });
  }
  const zoom = qs<HTMLButtonElement>(root, '[data-zoom]');
  zoom.addEventListener('click', () => {
    const on = zoom.getAttribute('aria-pressed') !== 'true';
    zoom.setAttribute('aria-pressed', String(on));
    stage.classList.toggle('zoom', on);
    // A scroller needs a tab stop and a name so keyboard users can pan it (A11Y-102, U-04).
    if (on) {
      scroller.tabIndex = 0;
      scroller.setAttribute('role', 'region');
      scroller.setAttribute('aria-label', TEXT.zoomRegion);
    } else {
      scroller.removeAttribute('tabindex');
      scroller.removeAttribute('role');
      scroller.removeAttribute('aria-label');
    }
  });

  // Size and timings (separate values: plan 4.5, backlog SR-041 item 4).
  qs(root, '[data-testid="result-size"]').textContent = `${input.after.width} × ${input.after.height} px`;
  const t = input.timings;
  qs(root, '[data-testid="time-load"]').textContent = TEXT.loadTime(formatMs(t.loadMs + t.warmupMs), t.modelCached);
  qs(root, '[data-load-detail]').textContent = TEXT.loadDetail(t.modelCached, formatBytes(t.modelBytes));
  qs(root, '[data-testid="time-enhance"]').textContent = TEXT.enhanceTime(formatMs(t.enhanceMs));

  if (input.note) {
    const note = document.createElement('p');
    note.className = 'help';
    note.textContent = input.note;
    qs(root, '.result-size-line').after(note);
  }
  if (input.honestyWarning) qs(root, '[data-result-warning]').append(input.honestyWarning);

  if (input.testRows) renderMetrics(root, input);

  setupExport(root, input);
  return { heading: qs(root, '#result-heading'), destroy: () => host.replaceChildren() };
}

function renderMetrics(root: HTMLElement, input: ResultInput): void {
  const rows = input.testRows ?? [];
  const slot = qs(root, '[data-metrics]');
  slot.replaceChildren(cloneTemplate('metrics-template'));
  const body = qs(slot, 'tbody');
  for (const row of rows) {
    const isBicubic = row.method === 'bicubic';
    const tr = document.createElement('tr');
    tr.dataset.method = isBicubic ? 'bicubic' : 'model';
    const cells = [
      isBicubic ? 'Bicubic' : TEXT.modelRowLabel(input.qualityLabel, input.scale),
      formatPsnr(row.psnr),
      Number.isNaN(row.ssim) ? 'n/a' : formatSsim(row.ssim),
      row.enhanceMs === null ? 'n/a' : formatMs(row.enhanceMs),
    ];
    for (const text of cells) {
      const td = document.createElement('td');
      td.textContent = text;
      tr.append(td);
    }
    body.append(tr);
  }
  const truth = input.original ?? input.after;
  qs(slot, '[data-basis]').textContent = TEXT.basis(truth.width, truth.height, input.scale);
  qs<HTMLButtonElement>(slot, '[data-csv]').addEventListener('click', () => {
    const blob = new Blob([rowsToCsv(rows)], { type: 'text/csv' });
    const name = `${fileStem(input.originalName)}_test_results.csv`;
    triggerDownload(blob, name);
    input.onStatus(TEXT.statusExport(name));
  });
}

function setupExport(root: HTMLElement, input: ResultInput): void {
  const select = qs<HTMLSelectElement>(root, '#export-format');
  const quality = qs<HTMLInputElement>(root, '#export-quality');
  const qualityField = qs<HTMLElement>(root, '[data-quality-field]');
  const qualityValue = qs<HTMLOutputElement>(root, '[data-quality-value]');
  const preview = qs(root, '[data-filename]');
  const download = qs<HTMLButtonElement>(root, '[data-download]');
  const format = (): ExportFormat => (select.value === 'jpeg' || select.value === 'webp' ? select.value : 'png');

  const refresh = (): void => {
    const f = format();
    qualityField.hidden = f === 'png';
    qualityValue.textContent = quality.value;
    preview.textContent = TEXT.fileNamePreview(exportFileName(input.originalName, input.scale, MIME[f]));
  };
  select.addEventListener('change', refresh);
  quality.addEventListener('input', refresh);
  refresh();

  let busy = false;
  download.addEventListener('click', () => {
    if (busy) return;
    busy = true;
    const f = format();
    encodeForExport(imageToCanvas(input.after), f, Number(quality.value) / 100, input.originalName, input.scale)
      .then((res) => {
        triggerDownload(res.blob, res.fileName);
        input.onStatus(res.fellBack ? TEXT.statusFallback(FORMAT_LABEL[f]) : TEXT.statusExport(res.fileName));
      })
      .catch(() => input.onError(TEXT.exportFailed))
      .finally(() => {
        busy = false;
      });
  });
}
