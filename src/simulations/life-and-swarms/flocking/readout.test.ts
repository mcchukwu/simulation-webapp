import { describe, expect, it } from 'vitest';
import { CHART_SAMPLES, SAMPLE_MS, readFlockSnapshot } from './readout';

describe('flock readout', () => {
  it('reads order, spread and bird count', () => {
    const reading = readFlockSnapshot(() => ({ order: 0.72, spread: 8.5, birds: 900 }));
    expect(reading).toEqual({ order: 0.72, spread: 8.5, birds: 900 });
  });

  it('falls back to zero for bad fields and clamps order', () => {
    expect(readFlockSnapshot(() => ({ order: 'many', spread: Number.NaN, birds: true }))).toEqual({
      order: 0,
      spread: 0,
      birds: 0,
    });
    expect(readFlockSnapshot(() => ({ order: 1.4, spread: -2, birds: 12.8 }))).toEqual({
      order: 1,
      spread: 0,
      birds: 12,
    });
    expect(readFlockSnapshot(() => ({ order: -0.2 })).order).toBe(0);
  });

  it('samples six seconds of history at eight samples per second', () => {
    expect(CHART_SAMPLES * SAMPLE_MS).toBe(6000);
    expect(SAMPLE_MS).toBe(125);
  });
});
