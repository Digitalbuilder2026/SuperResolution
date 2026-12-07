import { afterEach, describe, expect, it, vi } from 'vitest';
import { encodeForExport, exportFileName, fileStem } from '../../src/lib/export';

describe('exportFileName', () => {
  it('builds <stem>_enhanced_<scale>x.<ext>', () => {
    expect(exportFileName('cat photo.final.PNG', 4, 'image/png')).toBe('cat photo.final_enhanced_4x.png');
    expect(exportFileName('cat.jpeg', 2, 'image/jpeg')).toBe('cat_enhanced_2x.jpg');
    expect(exportFileName('cat.png', 3, 'image/webp')).toBe('cat_enhanced_3x.webp');
  });
  it('handles odd names and unknown MIME', () => {
    expect(exportFileName('', 2, 'image/png')).toBe('image_enhanced_2x.png');
    expect(exportFileName('.hidden', 2, 'image/png')).toBe('hidden_enhanced_2x.png');
    expect(exportFileName('C:\\pics\\dog.gif', 2, 'image/png')).toBe('dog_enhanced_2x.png');
    expect(exportFileName('a/b/dog.gif', 2, 'application/x-unknown')).toBe('dog_enhanced_2x.png');
  });
});

describe('exportFileName sanitising (security C2)', () => {
  it('removes a right-to-left override so the name cannot fake an extension', () => {
    const name = exportFileName('\u202Egnp.exe', 2, 'image/png');
    expect(name).toBe('gnp_enhanced_2x.png');
    expect(name).not.toMatch(/[\u202a-\u202e\u2066-\u2069]/);
  });
  it('keeps only the last path segment', () => {
    expect(exportFileName('../../a.png', 2, 'image/png')).toBe('a_enhanced_2x.png');
    expect(exportFileName('..\\..\\a.png', 2, 'image/png')).toBe('a_enhanced_2x.png');
  });
  it('strips control and reserved characters, trims dots and spaces', () => {
    expect(exportFileName('a<b>:"|?*c\u0000\n.png', 2, 'image/png')).toBe('abc_enhanced_2x.png');
    expect(exportFileName('  ..name.. .png', 2, 'image/png')).toBe('name_enhanced_2x.png');
    expect(exportFileName('..', 2, 'image/png')).toBe('image_enhanced_2x.png');
    expect(exportFileName('\u202e\u2066', 2, 'image/png')).toBe('image_enhanced_2x.png');
  });
  it('caps the stem at 100 characters', () => {
    const name = exportFileName(`${'x'.repeat(300)}.png`, 2, 'image/png');
    expect(name).toBe(`${'x'.repeat(100)}_enhanced_2x.png`);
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

describe('fileStem code points and invisible characters (security SEC-10)', () => {
  it('never splits a surrogate pair when cutting to 100 characters', () => {
    const name = `${'a'.repeat(99)}😀😀.png`;
    const stem = fileStem(name);
    expect([...stem]).toHaveLength(100);
    expect(stem.endsWith('😀')).toBe(true);
    expect(stem).not.toMatch(/[\ud800-\udbff](?![\udc00-\udfff])/);
  });
  it('removes soft hyphen, line separators and word joiners', () => {
    expect(fileStem('a\u00adb\u2028c\u2029d\u2060e.png')).toBe('abcde');
  });
});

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
