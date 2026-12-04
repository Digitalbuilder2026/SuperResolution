import { afterEach, describe, expect, it, vi } from 'vitest';
import { encodeForExport, exportFileName } from '../../src/lib/export';

describe('exportFileName', () => {
  it('builds <stem>_enhanced_<scale>x.<ext>', () => {
    expect(exportFileName('cat photo.final.PNG', 4, 'image/png')).toBe('cat photo.final_enhanced_4x.png');
    expect(exportFileName('cat.jpeg', 2, 'image/jpeg')).toBe('cat_enhanced_2x.jpg');
    expect(exportFileName('cat.png', 3, 'image/webp')).toBe('cat_enhanced_3x.webp');
  });
  it('handles odd names and unknown MIME', () => {
    expect(exportFileName('', 2, 'image/png')).toBe('image_enhanced_2x.png');
    expect(exportFileName('.hidden', 2, 'image/png')).toBe('.hidden_enhanced_2x.png');
    expect(exportFileName('C:\\pics\\dog.gif', 2, 'image/png')).toBe('dog_enhanced_2x.png');
    expect(exportFileName('a/b/dog.gif', 2, 'application/x-unknown')).toBe('dog_enhanced_2x.png');
  });
});

interface FakeCanvas {
  width: number;
  height: number;
  calls: string[];
  toBlobArgs?: { type: string; quality: number | undefined };
  toBlob(cb: (b: Blob | null) => void, type: string, quality?: number): void;
  getContext(kind: string): unknown;
}

function fakeCanvas(produce: (type: string) => Blob | null): FakeCanvas {
  const c: FakeCanvas = {
    width: 4,
    height: 3,
    calls: [],
    toBlob(cb, type, quality) {
      c.toBlobArgs = { type, quality };
      cb(produce(type));
    },
    getContext() {
      return {
        set fillStyle(v: string) { c.calls.push(`fillStyle=${v}`); },
        fillRect: () => c.calls.push('fillRect'),
        drawImage: () => c.calls.push('drawImage'),
      };
    },
  };
  return c;
}

const asCanvas = (c: FakeCanvas) => c as unknown as HTMLCanvasElement;

afterEach(() => vi.unstubAllGlobals());

describe('encodeForExport', () => {
  it('PNG: no quality argument, no fallback', async () => {
    const c = fakeCanvas((t) => new Blob(['x'], { type: t }));
    const r = await encodeForExport(asCanvas(c), 'png', 0.9, 'cat.jpg', 4);
    expect(c.toBlobArgs).toEqual({ type: 'image/png', quality: undefined });
    expect(r).toMatchObject({ fileName: 'cat_enhanced_4x.png', fellBack: false });
  });

  it('JPEG: clamps quality, draws on white first, names .jpg', async () => {
    const flat = fakeCanvas((t) => new Blob(['x'], { type: t }));
    vi.stubGlobal('document', { createElement: () => flat });
    const src = fakeCanvas(() => null);
    const r = await encodeForExport(asCanvas(src), 'jpeg', 0.1, 'cat.png', 2);
    expect(flat.calls).toEqual(['fillStyle=#ffffff', 'fillRect', 'drawImage']);
    expect(flat.toBlobArgs).toEqual({ type: 'image/jpeg', quality: 0.5 });
    expect(r).toMatchObject({ fileName: 'cat_enhanced_2x.jpg', fellBack: false });
  });

  it('clamps quality above 1', async () => {
    const c = fakeCanvas((t) => new Blob(['x'], { type: t }));
    await encodeForExport(asCanvas(c), 'webp', 7, 'cat.png', 2);
    expect(c.toBlobArgs).toEqual({ type: 'image/webp', quality: 1 });
  });

  it('WebP unsupported (browser returns PNG): file name and fellBack follow blob.type', async () => {
    const c = fakeCanvas(() => new Blob(['x'], { type: 'image/png' }));
    const r = await encodeForExport(asCanvas(c), 'webp', 0.9, 'cat.png', 3);
    expect(r).toMatchObject({ fileName: 'cat_enhanced_3x.png', fellBack: true });
  });

  it('rejects when the browser cannot encode (toBlob gives null)', async () => {
    const c = fakeCanvas(() => null);
    await expect(encodeForExport(asCanvas(c), 'png', 0.9, 'cat.png', 2)).rejects.toThrow('Image encoding failed');
  });
});
