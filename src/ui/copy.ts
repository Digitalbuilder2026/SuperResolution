// Dynamic strings from docs/design/copy.md. Static text lives in index.html.
import type { RejectReason } from '../lib/upload';
import type { WorkerErrorCode } from '../enhance/messages';
import type { Quality } from '../enhance/registry';
import { formatBytes } from '../lib/format';

export interface ErrorText {
  heading: string;
  body: string;
}

export const QUALITY_LABEL: Record<Quality, string> = { fast: 'Fast', balanced: 'Balanced' };

export function uploadError(reason: RejectReason, detail: { bytes?: number; megapixels?: number } = {}): ErrorText {
  switch (reason) {
    case 'empty':
      return { heading: 'This file is empty.', body: 'The file has no data. Choose another image.' };
    case 'too-large':
      return {
        heading: 'This image is too large.',
        body: `The limit is 20 MB and this file is ${detail.bytes === undefined ? 'larger' : formatBytes(detail.bytes)}. Choose a smaller file, or shrink it first.`,
      };
    case 'svg':
      return {
        heading: "SVG files aren't supported.",
        body: 'SVG images can contain code, so this app never opens them. Choose a PNG, JPEG, WebP or GIF image.',
      };
    case 'unsupported-type':
      return { heading: "This file can't be opened.", body: "It isn't a PNG, JPEG, WebP or GIF image. Choose one of those formats." };
    case 'too-many-pixels':
      return {
        heading: 'This image has too many pixels.',
        body: `The limit is 25 megapixels${detail.megapixels === undefined ? '' : ` and this image has ${detail.megapixels.toFixed(1)} megapixels`}. Choose a smaller image, or reduce its dimensions first.`,
      };
    case 'decode-failed':
      return { heading: "This image can't be read.", body: 'The file may be damaged or incomplete. Try another copy of the image.' };
  }
}

export interface EnhanceErrorText extends ErrorText {
  retry: boolean;
  smallerScale: boolean;
}

export function enhanceError(code: WorkerErrorCode): EnhanceErrorText {
  switch (code) {
    case 'load-failed':
      return { heading: "The AI model didn't load.", body: 'The model files could not be read from this site. Check your connection and try again.', retry: true, smallerScale: false };
    case 'enhance-failed':
      return {
        heading: 'Enhancement failed.',
        body: 'Something went wrong while enlarging your image. Your image is unchanged. Try again, or choose a smaller scale or Fast quality.',
        retry: true,
        smallerScale: true,
      };
    case 'out-of-memory':
      return {
        heading: 'This device ran out of memory.',
        body: 'The image is too big for this scale on this device. Choose a smaller scale, use Fast quality, or use a smaller image.',
        retry: false,
        smallerScale: true,
      };
    case 'bad-request':
      return { heading: 'The request was not valid.', body: 'This is a problem in the app, not in your image. Reload the page and try again.', retry: true, smallerScale: false };
  }
}

export const TEXT = {
  noWorker: { heading: "This browser can't run the enhancer.", body: 'Try a current version of Chrome, Edge, Firefox or Safari.' },
  exportFailed: { heading: 'Download failed.', body: 'Try another format, such as PNG.' },
  testTooSmall: (min: number): ErrorText => ({
    heading: 'Test mode needs a larger image.',
    body: `Choose an image at least ${min} px on its shorter side, or a smaller scale.`,
  }),
  dragValid: 'Drop to load image',
  dragInvalid: 'Only PNG, JPEG, WebP or GIF images',
  dropHeading: 'Drop an image here',
  loaded: (name: string, w: number, h: number): string => `${name}, ${w} × ${h} px`,
  statusLoaded: (w: number, h: number): string => `Image loaded, ${w} by ${h} pixels.`,
  statusSample: (w: number, h: number): string => `Sample loaded, ${w} by ${h} pixels.`,
  statusDownloading: 'Downloading model.',
  statusEnhancing: (scale: number, quality: string): string => `Enhancing ${scale}× with ${quality}.`,
  statusDone: (w: number, h: number, seconds: number): string => `Done. ${w} by ${h} pixels in ${seconds.toFixed(1)} seconds.`,
  statusDoneTest: 'Done. Test results are ready.',
  statusCancelled: 'Enhancement cancelled. Your image and settings are kept.',
  statusExport: (name: string): string => `Download started: ${name}`,
  statusFallback: (format: string): string => `This browser can't save ${format}. Saved as PNG instead.`,
  // docs/design/copy.md section 4 (approved 2026-12-07): visible line under the result size and once in the status.
  statusDownscaled: (fromW: number, fromH: number, toW: number, toH: number, edge: number, scale: number): string =>
    `Your image was reduced from ${fromW} × ${fromH} to ${toW} × ${toH} px first. This model accepts up to ${edge} px on the longest side. The result is ${scale}× the reduced size.`,
  technicalDetails: (message: string, code?: string): string => `Technical details: ${code ? `${code}: ` : ''}${message}`,
  downloadingModel: (quality: string, size: string): string => `Downloading ${quality} model (${size}, first time only)`,
  loadingFromCache: 'Loading model from cache',
  enhancingLine: (scale: number, quality: string, pct: number): string => `Enhancing ${scale}×, ${quality} · ${pct}%`,
  progressNameModel: 'Model download progress',
  progressNameEnhance: 'Enhancement progress',
  zoomRegion: 'Enlarged image, scrollable',
  captionBefore: 'Before: bicubic',
  captionAfter: (scale: number): string => `After: AI, ${scale}×`,
  altBefore: (scale: number): string => `Original enlarged ${scale}× with bicubic`,
  altAfter: (scale: number, quality: string): string => `Enhanced ${scale}× with ${quality}`,
  altOriginalCrop: (w: number, h: number): string => `Known original: centre crop of your image, ${w} × ${h} px`,
  sliderValueText: (n: number): string => `${n}% Before (bicubic), ${100 - n}% After (AI)`,
  loadTime: (ms: string, cached: boolean): string => `Model load: ${ms}${cached ? ' (cached)' : ''}`,
  enhanceTime: (ms: string): string => `Enhance: ${ms}`,
  loadDetail: (cached: boolean, bytes: string): string => (cached ? 'Loaded from cache.' : `Downloaded ${bytes}.`),
  fileNamePreview: (name: string): string => `File name: ${name}`,
  basis: (w: number, h: number, scale: number): string => `Measured on a ${w} × ${h} px crop of your image, shrunk ${scale}× and enlarged again.`,
  modelRowLabel: (quality: string, scale: number): string => `AI: ${quality} ×${scale}`,
  tryAgain: 'Try again',
  smallerScale: 'Try a smaller scale',
} as const;
