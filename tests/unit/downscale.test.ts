import { describe, expect, it } from 'vitest';
import { fitSize } from '../../src/lib/downscale';

describe('fitSize', () => {
  it('leaves images that fit unchanged', () => {
    expect(fitSize(1024, 600, 1024)).toEqual({ width: 1024, height: 600 });
    expect(fitSize(10, 10, 768)).toEqual({ width: 10, height: 10 });
  });
  it('scales the longest side down to maxEdge, keeping the aspect ratio', () => {
    expect(fitSize(2048, 1024, 1024)).toEqual({ width: 1024, height: 512 });
    expect(fitSize(1000, 3000, 768)).toEqual({ width: 256, height: 768 });
  });
  it('never returns a side below 1 px', () => {
    expect(fitSize(5000, 1, 768)).toEqual({ width: 768, height: 1 });
  });
});
