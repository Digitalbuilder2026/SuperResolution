import { describe, expect, it } from 'vitest';
import { formatBytes, formatMs } from '../../src/lib/format';

describe('formatMs', () => {
  it('uses ms below one second', () => {
    expect(formatMs(840)).toBe('840 ms');
    expect(formatMs(0)).toBe('0 ms');
    expect(formatMs(999.4)).toBe('999 ms');
  });
  it('uses seconds with one decimal from 1000 ms', () => {
    expect(formatMs(1000)).toBe('1.0 s');
    expect(formatMs(2400)).toBe('2.4 s');
    expect(formatMs(61_250)).toBe('61.3 s');
  });
  it('guards invalid input', () => {
    expect(formatMs(NaN)).toBe('0 ms');
    expect(formatMs(-5)).toBe('0 ms');
  });
});

describe('formatBytes', () => {
  it('formats model sizes in MB', () => {
    expect(formatBytes(2_831_155)).toBe('2.7 MB');
    expect(formatBytes(1_048_576)).toBe('1.0 MB');
  });
  it('handles small and large values', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(3 * 1024 ** 3)).toBe('3.0 GB');
  });
  it('guards invalid input', () => {
    expect(formatBytes(-1)).toBe('0 B');
    expect(formatBytes(Infinity)).toBe('0 B');
  });
});
