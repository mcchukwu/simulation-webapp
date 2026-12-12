import { describe, expect, it } from 'vitest';
import { makeRng } from './rng';

describe('makeRng', () => {
  it('returns the same sequence for the same seed', () => {
    const first = makeRng(12_345);
    const second = makeRng(12_345);

    const left = Array.from({ length: 100 }, () => first());
    const right = Array.from({ length: 100 }, () => second());
    expect(left).toEqual(right);
  });

  it('returns a different sequence for a different seed', () => {
    const first = makeRng(1);
    const second = makeRng(2);

    const left = Array.from({ length: 20 }, () => first());
    const right = Array.from({ length: 20 }, () => second());
    expect(left).not.toEqual(right);
  });

  it('normalises a negative seed', () => {
    expect(makeRng(-1)()).toBe(makeRng(0xffff_ffff)());
  });

  it('keeps every value in the half-open unit interval', () => {
    const next = makeRng(7);
    for (let i = 0; i < 10_000; i += 1) {
      const value = next();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('has a mean near one half over many samples', () => {
    const next = makeRng(42);
    let total = 0;
    const count = 20_000;
    for (let i = 0; i < count; i += 1) {
      total += next();
    }
    expect(total / count).toBeGreaterThan(0.49);
    expect(total / count).toBeLessThan(0.51);
  });
});
