// image.ts: the shared RGBA image type every module passes around (plan §4.1).
// Owner: cv-ml-engineer. Other modules import it; only CV edits it.

/** RGBA, 8 bits per channel, row-major, data.length === width * height * 4. */
export interface RGBAImage {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

/**
 * Build an RGBAImage, validating the dimensions and the buffer length.
 * Without `data`, the image is zero-filled (transparent black).
 */
export function makeImage(width: number, height: number, data?: Uint8ClampedArray): RGBAImage {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new RangeError(`image size must be positive integers, got ${width}x${height}`);
  }
  const expected = width * height * 4;
  if (data === undefined) return { width, height, data: new Uint8ClampedArray(expected) };
  if (data.length !== expected) {
    throw new RangeError(`RGBA data length ${data.length} does not match ${width}x${height}x4 = ${expected}`);
  }
  return { width, height, data };
}

/** Longest side in pixels. */
export function longestSide(img: { width: number; height: number }): number {
  return Math.max(img.width, img.height);
}
