// registry.test.ts: PL-01 model set, measured download sizes, main-thread safety.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { checkModelUrl, defaultModelPath, loadModelDefinition } from '../../src/enhance/definitions';
import { getModel, MODELS, modelFor, QUALITIES, resolveModelUrl, SCALES, type ModelId } from '../../src/enhance/registry';

const root = fileURLToPath(new URL('../../', import.meta.url));

describe('registry (PL-01)', () => {
  it('has exactly 6 entries: esrgan-slim and esrgan-medium x2, x3, x4', () => {
    expect(MODELS.map((m) => m.id).sort()).toEqual([
      'esrgan-medium-x2', 'esrgan-medium-x3', 'esrgan-medium-x4',
      'esrgan-slim-x2', 'esrgan-slim-x3', 'esrgan-slim-x4',
    ]);
    expect(SCALES).toEqual([2, 3, 4]);
    expect(QUALITIES).toEqual(['fast', 'balanced']);
  });

  it('entries are consistent', () => {
    for (const m of MODELS) {
      expect(m.id).toBe(`${m.pkg}-x${m.scale}`);
      expect(m.pkg).toBe(m.quality === 'fast' ? 'esrgan-slim' : 'esrgan-medium');
      expect(m.modelPath).toBe(`models/${m.pkg}/x${m.scale}/model.json`);
      expect(m.padding).toBeGreaterThan(0);
      expect(m.padding * 2).toBeLessThan(m.patchSize); // UpscalerJS throws otherwise
      expect(m.maxInputEdge).toBeGreaterThan(0);
      expect(m.maxInputEdge * m.scale).toBeLessThanOrEqual(4096); // output fits browser canvas limits
    }
  });

  it('downloadBytes equals model.json + shards measured in node_modules', () => {
    for (const m of MODELS) {
      const dir = `${root}node_modules/@upscalerjs/${m.pkg}/models/x${m.scale}`;
      const files = readdirSync(dir);
      expect(files).toContain('model.json');
      const total = files.reduce((s, f) => s + statSync(`${dir}/${f}`).size, 0);
      expect(m.downloadBytes, m.id).toBe(total);
    }
  });

  it('getModel / modelFor / resolveModelUrl', () => {
    expect(getModel('esrgan-slim-x4').scale).toBe(4);
    expect(() => getModel('esrgan-thick-x4' as ModelId)).toThrow(/unknown model/);
    expect(modelFor('balanced', 3).id).toBe('esrgan-medium-x3');
    expect(modelFor('fast', 2).id).toBe('esrgan-slim-x2');
    expect(resolveModelUrl(getModel('esrgan-slim-x4'), 'https://x.hf.space/sub/index.html'))
      .toBe('https://x.hf.space/sub/models/esrgan-slim/x4/model.json');
  });

  it('registry.ts imports nothing from tfjs, upscaler or @upscalerjs/*', () => {
    const src = readFileSync(`${root}src/enhance/registry.ts`, 'utf8');
    const specifiers = [...src.matchAll(/(?:import|export)[^'"]*from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]/g)]
      .map((m) => m[1] ?? m[2]);
    for (const s of specifiers) expect(s).not.toMatch(/^(@tensorflow\/|upscaler$|upscaler\/|@upscalerjs\/)/);
    expect(src).not.toMatch(/from\s+['"](@tensorflow|upscaler|@upscalerjs)/);
  });

  it('definitions.ts dynamically imports a definition for every id', () => {
    const src = readFileSync(`${root}src/enhance/definitions.ts`, 'utf8');
    for (const m of MODELS) {
      expect(src).toContain(`'${m.id}': () => import('@upscalerjs/${m.pkg}/${m.scale}x')`);
    }
    expect(src).not.toMatch(/^import\s+(?!type\b).*from\s+['"]@upscalerjs/m); // no static value imports
  });
});

describe('definitions.ts (security W-1: same-origin path under ./models/)', () => {
  const origin = 'https://digitalbuilder2026-superresolution.hf.space';

  it('every id loads a definition with a non-empty relative path under ./models/', async () => {
    for (const m of MODELS) {
      const def = await loadModelDefinition(m.id, undefined, origin);
      expect(def.path, m.id).toBe(`./models/${m.pkg}/x${m.scale}/model.json`);
      expect(def.scale, m.id).toBe(m.scale);
      expect(new URL(def.path!, `${origin}/sub/`).origin).toBe(origin);
    }
  });

  it('accepts the resolveModelUrl URL for the same entry', async () => {
    const m = getModel('esrgan-medium-x3');
    const url = resolveModelUrl(m, `${origin}/sub/index.html`);
    expect((await loadModelDefinition(m.id, url, origin)).path).toBe(url);
  });

  it('rejects cross-origin, wrong-model, query/hash and empty URLs', () => {
    const m = getModel('esrgan-slim-x2');
    expect(() => checkModelUrl(m, 'https://cdn.jsdelivr.net/npm/@upscalerjs/esrgan-slim@1.0.0/models/x2/model.json', origin)).toThrow(/same-origin/);
    expect(() => checkModelUrl(m, `${origin}/models/esrgan-slim/x4/model.json`, origin)).toThrow(/must end with/);
    expect(() => checkModelUrl(m, `${origin}/models/esrgan-slim/x2/model.json?x=1`, origin)).toThrow(/must end with/);
    expect(() => checkModelUrl(m, '', origin)).toThrow(/must end with/);
    expect(defaultModelPath(m)).toBe('./models/esrgan-slim/x2/model.json');
  });

  // `model` as a property of the options object: `{ model: x }`, `{ model }` or `{ ..., model }`.
  const hasModelProp = (args: string): boolean => /[{,]\s*model\s*[:,}]/.test(args);

  it('model-property check accepts model:/shorthand and rejects empty options', () => {
    for (const ok of ['{ model }', '{ model: def }', '{ foo, model }', '{model:{ ...definition }']) expect(hasModelProp(ok), ok).toBe(true);
    for (const bad of ['', '{}', '{ models }', '{ myModel }', '{ modelX: 1 }']) expect(hasModelProp(bad), bad).toBe(false);
  });

  it('no source file constructs new Upscaler() without a model', () => {
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) =>
      statSync(`${d}/${f}`).isDirectory() ? walk(`${d}/${f}`) : /\.(ts|js)$/.test(f) ? [`${d}/${f}`] : []);
    for (const file of walk(`${root}src`)) {
      const src = readFileSync(file, 'utf8');
      for (const m of src.matchAll(/new\s+Upscaler\s*\(([^)]*)\)?/g)) {
        expect(hasModelProp(m[1] ?? ''), `${file}: ${m[0]}`).toBe(true);
      }
    }
  });
});
