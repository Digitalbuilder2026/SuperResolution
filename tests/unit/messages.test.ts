// messages.test.ts: runtime guards of the worker protocol (plan §4.4, security review F1-F3, W-2).
// Owner: browser-performance-engineer.
import { describe, expect, it } from 'vitest';
import {
  MAX_PIXELS,
  assertNever,
  classifyError,
  isAllowedModelUrl,
  isModelId,
  isToWorker,
} from '../../src/enhance/messages';

const ORIGIN = 'http://127.0.0.1:4173';
const load = { type: 'load', modelId: 'esrgan-slim-x2', modelUrl: `${ORIGIN}/models/esrgan-slim/x2/model.json`, patchSize: 64, padding: 2 };
const enhance = (w: number, h: number, bytes = w * h * 4) => ({
  type: 'enhance', id: 1, modelId: 'esrgan-slim-x2', width: w, height: h, pixels: new ArrayBuffer(bytes),
});

describe('isToWorker', () => {
  it('accepts the three well-formed messages', () => {
    expect(isToWorker(load)).toBe(true);
    expect(isToWorker(enhance(4, 3))).toBe(true);
    expect(isToWorker({ type: 'abort', id: 7 })).toBe(true);
  });

  it('rejects unknown types and non-objects (F1)', () => {
    for (const bad of [null, undefined, 42, 'load', [], {}, { type: 'eval', code: 'x' }, { type: 'LOAD' }]) {
      expect(isToWorker(bad)).toBe(false);
    }
  });

  it('rejects unknown model ids (F2)', () => {
    expect(isToWorker({ ...load, modelId: 'esrgan-thick-x4' })).toBe(false);
    expect(isToWorker({ ...load, modelId: 'esrgan-slim-x8' })).toBe(false);
    expect(isToWorker({ ...enhance(2, 2), modelId: '../../evil' })).toBe(false);
  });

  it('validates enhance size and buffer length (F2)', () => {
    expect(isToWorker(enhance(0, 3))).toBe(false);
    expect(isToWorker(enhance(-1, 3, 12))).toBe(false);
    expect(isToWorker(enhance(2.5, 2, 20))).toBe(false);
    expect(isToWorker(enhance(4, 3, 47))).toBe(false); // one byte short
    expect(isToWorker({ ...enhance(2, 2), pixels: new Uint8Array(16) })).toBe(false); // view, not ArrayBuffer
  });

  it('rejects images over 25 megapixels without allocating them (F2)', () => {
    const w = 5001;
    const h = 5000; // 25,005,000 px
    expect(w * h).toBeGreaterThan(MAX_PIXELS);
    // byteLength cannot match without a 100 MB buffer, so fake one: the pixel cap must fail first.
    const fakeBuffer = (bytes: number): ArrayBuffer => Object.create(ArrayBuffer.prototype, { byteLength: { value: bytes } });
    expect(isToWorker({ ...enhance(1, 1), width: w, height: h, pixels: fakeBuffer(w * h * 4) })).toBe(false);
    expect(isToWorker({ ...enhance(1, 1), width: 5000, height: h, pixels: fakeBuffer(5000 * h * 4) })).toBe(true); // exactly 25 MP is allowed
  });

  it('validates load patch settings (UpscalerJS needs padding * 2 < patchSize)', () => {
    expect(isToWorker({ ...load, patchSize: 0 })).toBe(false);
    expect(isToWorker({ ...load, padding: -1 })).toBe(false);
    expect(isToWorker({ ...load, padding: 32 })).toBe(false);
    expect(isToWorker({ ...load, padding: 31 })).toBe(true);
    expect(isToWorker({ ...load, modelUrl: 42 })).toBe(false);
  });

  it('validates abort ids', () => {
    expect(isToWorker({ type: 'abort', id: -1 })).toBe(false);
    expect(isToWorker({ type: 'abort', id: '1' })).toBe(false);
  });
});

describe('isModelId', () => {
  it('knows exactly the 6 shipped models', () => {
    for (const p of ['esrgan-slim', 'esrgan-medium']) for (const s of [2, 3, 4]) expect(isModelId(`${p}-x${s}`)).toBe(true);
    expect(isModelId('esrgan-medium-x8')).toBe(false);
    expect(isModelId(undefined)).toBe(false);
  });
});

describe('isAllowedModelUrl (W-2)', () => {
  it('accepts the registry path on our origin, also under a sub-path', () => {
    expect(isAllowedModelUrl(load.modelUrl, 'esrgan-slim-x2', ORIGIN)).toBe(true);
    expect(isAllowedModelUrl(`${ORIGIN}/spaces/app/models/esrgan-slim/x2/model.json`, 'esrgan-slim-x2', ORIGIN)).toBe(true);
  });

  it('rejects other origins, CDNs, schemes and other paths', () => {
    const bad = [
      'https://cdn.jsdelivr.net/npm/@upscalerjs/esrgan-slim@1.0.0/models/x2/model.json',
      'http://127.0.0.1:9999/models/esrgan-slim/x2/model.json',
      `${ORIGIN}/models/esrgan-slim/x4/model.json`, // a different model than the id
      `${ORIGIN}/models/esrgan-slim/x2/model.json?x=1`,
      `${ORIGIN}/models/esrgan-slim/x2/model.json#a`,
      `${ORIGIN}/evil-models/esrgan-slim/x2/model.json`,
      'data:application/json,{}',
      'javascript:alert(1)',
      'models/esrgan-slim/x2/model.json', // not absolute
      '',
    ];
    for (const url of bad) expect(isAllowedModelUrl(url, 'esrgan-slim-x2', ORIGIN), url).toBe(false);
  });
});

describe('classifyError', () => {
  it('maps GPU memory failures to out-of-memory', () => {
    expect(classifyError('WebGL context lost', 'enhance')).toBe('out-of-memory');
    expect(classifyError('Failed to compile fragment shader.', 'load')).toBe('out-of-memory');
    expect(classifyError('Requested texture size exceeds; out of memory', 'enhance')).toBe('out-of-memory');
  });
  it('otherwise uses the phase', () => {
    expect(classifyError('404 Not Found', 'load')).toBe('load-failed');
    expect(classifyError('shape mismatch', 'enhance')).toBe('enhance-failed');
  });
});

describe('assertNever', () => {
  it('throws for a value that should not exist', () => {
    expect(() => assertNever({ type: 'bogus' } as never)).toThrow(/Unhandled message/);
  });
});
