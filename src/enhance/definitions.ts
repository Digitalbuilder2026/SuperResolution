// definitions.ts: WORKER ONLY. Dynamic imports of the UpscalerJS model definitions,
// so the main-thread bundle never pulls in @upscalerjs/* or tfjs.
// The ModelDefinition type comes from 'upscaler' (upscaler@1.0.0 re-exports it from its
// shared types); @upscalerjs/core is not installed as a separate package.
//
// Security (security-privacy-reviewer W-1, docs/security/csp.md §1.5): every definition we
// hand out carries a non-empty, same-origin `path` under ./models/, so UpscalerJS never
// falls back to its jsDelivr/unpkg lookup (decision PL-02, CSP connect-src 'self').
import type { ModelDefinition } from 'upscaler';
import { getModel, type ModelEntry, type ModelId } from './registry';

const LOADERS: Record<ModelId, () => Promise<{ default: ModelDefinition }>> = {
  'esrgan-slim-x2': () => import('@upscalerjs/esrgan-slim/2x'),
  'esrgan-slim-x3': () => import('@upscalerjs/esrgan-slim/3x'),
  'esrgan-slim-x4': () => import('@upscalerjs/esrgan-slim/4x'),
  'esrgan-medium-x2': () => import('@upscalerjs/esrgan-medium/2x'),
  'esrgan-medium-x3': () => import('@upscalerjs/esrgan-medium/3x'),
  'esrgan-medium-x4': () => import('@upscalerjs/esrgan-medium/4x'),
};

/** Default path: relative, so same-origin by construction, e.g. './models/esrgan-slim/x4/model.json'. */
export function defaultModelPath(entry: ModelEntry): string {
  return `./${entry.modelPath}`;
}

/**
 * Throws unless `modelUrl` is same-origin with `origin` and points at this entry's
 * weights ('.../models/<pkg>/x<n>/model.json'). Returns the normalised absolute URL.
 */
export function checkModelUrl(entry: ModelEntry, modelUrl: string, origin: string): string {
  let url: URL;
  try {
    url = new URL(modelUrl, origin);
  } catch {
    throw new Error(`model URL is not a valid URL: ${modelUrl}`);
  }
  if (url.origin !== new URL(origin).origin) {
    throw new Error(`model URL must be same-origin (${new URL(origin).origin}), got ${url.origin}`);
  }
  if (!url.pathname.endsWith(`/${entry.modelPath}`) || url.search || url.hash) {
    throw new Error(`model URL for ${entry.id} must end with /${entry.modelPath}, got ${url.pathname}`);
  }
  return url.href;
}

/**
 * Definition for `id`, always with a non-empty same-origin `path`.
 * Without `modelUrl`: path = './models/<pkg>/x<n>/model.json'.
 * With `modelUrl` (absolute, from resolveModelUrl): checked by checkModelUrl against
 * `origin` (default: the worker's own origin) and used as the path.
 */
export async function loadModelDefinition(
  id: ModelId,
  modelUrl?: string,
  origin: string = globalThis.location?.origin ?? '',
): Promise<ModelDefinition> {
  const entry = getModel(id); // throws on unknown id
  const load = LOADERS[id];
  const def = (await load()).default;
  const path = modelUrl === undefined ? defaultModelPath(entry) : checkModelUrl(entry, modelUrl, origin);
  return { ...def, path };
}
