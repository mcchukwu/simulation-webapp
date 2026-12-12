import { describe, expect, it } from 'vitest';
import { clamp } from './math';

describe('clamp', () => {
  it('returns a value already inside the range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('raises a value below the minimum', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
  });

  it('lowers a value above the maximum', () => {
    expect(clamp(42, 0, 10)).toBe(10);
  });

  it('keeps the bounds themselves', () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });

  it('rejects an inverted range', () => {
    expect(() => clamp(1, 10, 0)).toThrow(RangeError);
  });
});
