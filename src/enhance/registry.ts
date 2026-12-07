// registry.ts: the 6 enhancement models (decision PL-01): esrgan-slim and
// esrgan-medium at x2, x3, x4. Main-thread safe: imports nothing from
// @tensorflow/tfjs, upscaler or @upscalerjs/* (worker-only code is in definitions.ts).
//
// Tiling and input caps (measured 2026-12-04, cv-ml-engineer P1 report; tfjs 4.11.0 cpu
// backend in Node, esrgan-slim x2 on a 96x96 textured input, tiled vs untiled output):
// - patchSize 64: one fixed tile shape for every model, so WebGL compiles shaders for
//   one shape (warm up with the same value) and per-tile GPU memory stays bounded on
//   phones. In upscaler 1.0.0 (image-utils.js, get1DPatch) the padding lies INSIDE the
//   64 px tile: the first tile advances 64 - padding px, later ones 64 - 2*padding.
//   With padding 4 a 128 px side needs 3 tiles (128 px sample: 3x3 = 9 tiles),
//   256 px: 5x5 = 25, 1024 px: 19x19 = 361. Inputs smaller than 64 px use one smaller tile.
// - padding 4: padding 2 (the UpscalerJS docs' minimum) left seams of up to 18.3 grey
//   levels (PSNR 53.3 dB vs untiled); padding 4 cut that to 4.2 levels (63.9 dB). Cost:
//   about (64/56)^2 = 1.31x tiles for large images vs (64/60)^2 = 1.14x with padding 2.
//   Padding 8 was near exact but (64/48)^2 = 1.78x. Must stay < patchSize / 2
//   (UpscalerJS throws otherwise).
// - maxInputEdge: slim 1024 (upscalerjs-api skill default), so the output long side
//   is at most 4096 px (16.8 MP at x4, Safari's canvas area limit for a square).
//   medium 768: measured about 3.0x slim's time per input pixel (1.46 vs 0.49 ms/px,
//   cpu backend); 768^2 is 0.56x the pixels of 1024^2, so medium's worst case is about
//   1.7x slim's instead of 3x. Provisional policy until browser-performance-engineer
//   measures real devices (docs/perf.md).

export type Scale = 2 | 3 | 4;
export type Quality = 'fast' | 'balanced'; // fast = esrgan-slim, balanced = esrgan-medium
export type ModelPackage = 'esrgan-slim' | 'esrgan-medium';
export type ModelId = `${ModelPackage}-x${Scale}`;

export interface ModelEntry {
  readonly id: ModelId;
  readonly pkg: ModelPackage;
  readonly scale: Scale;
  readonly quality: Quality;
  readonly label: string;
  readonly modelPath: string;     // relative to the app base
  readonly downloadBytes: number; // model.json + shards, measured from node_modules (v1.0.0)
  readonly patchSize: number;
  readonly padding: number;
  readonly maxInputEdge: number;
}

export const SCALES: readonly Scale[] = [2, 3, 4];
export const QUALITIES: readonly Quality[] = ['fast', 'balanced'];

const PKG: Record<Quality, ModelPackage> = { fast: 'esrgan-slim', balanced: 'esrgan-medium' };
const LABEL: Record<Quality, string> = { fast: 'Fast (ESRGAN slim)', balanced: 'Balanced (ESRGAN medium)' };
const MAX_INPUT_EDGE: Record<Quality, number> = { fast: 1024, balanced: 768 };

// `find node_modules/@upscalerjs/<pkg>/models/x<n> -type f -printf '%s\n' | awk '{s+=$1} END {print s}'`
// on @upscalerjs/esrgan-slim@1.0.0 and @upscalerjs/esrgan-medium@1.0.0; tests/unit/registry.test.ts re-measures.
const DOWNLOAD_BYTES: Record<ModelId, number> = {
  'esrgan-slim-x2': 900_636,
  'esrgan-slim-x3': 919_596,
  'esrgan-slim-x4': 946_140,
  'esrgan-medium-x2': 2_802_991,
  'esrgan-medium-x3': 2_821_951,
  'esrgan-medium-x4': 2_848_495,
};

export const PATCH_SIZE = 64;
export const PADDING = 4;

export const MODELS: readonly ModelEntry[] = Object.freeze(
  QUALITIES.flatMap((quality) =>
    SCALES.map((scale): ModelEntry => {
      const pkg = PKG[quality];
      const id: ModelId = `${pkg}-x${scale}`;
      return Object.freeze({
        id,
        pkg,
        scale,
        quality,
        label: LABEL[quality],
        modelPath: `models/${pkg}/x${scale}/model.json`,
        downloadBytes: DOWNLOAD_BYTES[id],
        patchSize: PATCH_SIZE,
        padding: PADDING,
        maxInputEdge: MAX_INPUT_EDGE[quality],
      });
    }),
  ),
);

/** Throws on an unknown id. */
export function getModel(id: ModelId): ModelEntry {
  const entry = MODELS.find((m) => m.id === id);
  if (!entry) throw new Error(`unknown model id: ${String(id)}`);
  return entry;
}

export function modelFor(quality: Quality, scale: Scale): ModelEntry {
  return getModel(`${PKG[quality]}-x${scale}`);
}

/** Absolute weights URL under the app base (self-hosted, decision PL-02). */
export function resolveModelUrl(entry: ModelEntry, baseURI: string): string {
  return new URL(entry.modelPath, baseURI).href;
}
