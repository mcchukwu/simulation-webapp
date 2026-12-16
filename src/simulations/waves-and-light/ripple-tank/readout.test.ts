import { describe, expect, it } from 'vitest';
import { CHART_SAMPLES, SAMPLE_MS, readTankSnapshot } from './readout';

describe('ripple tank readout', () => {
  it('reads frequency, energy and drops from the snapshot', () => {
    const reading = readTankSnapshot(() => ({ frequency: 1.25, energy: 0.4, drops: 3 }));
    expect(reading).toEqual({ frequency: 1.25, energy: 0.4, drops: 3 });
  });

  it('falls back to zero for missing or non-numeric fields', () => {
    const reading = readTankSnapshot(() => ({
      frequency: 'fast',
      energy: true,
      drops: undefined as unknown as number,
    }));
    expect(reading).toEqual({ frequency: 0, energy: 0, drops: 0 });
  });

  it('clamps energy into the chart range and drops to whole stones', () => {
    expect(readTankSnapshot(() => ({ frequency: -2, energy: 1.4, drops: 2.6 }))).toEqual({
      frequency: 0,
      energy: 1,
      drops: 2,
    });
    expect(readTankSnapshot(() => ({ frequency: 1, energy: -0.2, drops: -1 }))).toEqual({
      frequency: 1,
      energy: 0,
      drops: 0,
    });
  });

  it('samples six seconds of history at eight samples per second', () => {
    expect(CHART_SAMPLES * SAMPLE_MS).toBe(6000);
    expect(SAMPLE_MS).toBe(125);
  });
});
