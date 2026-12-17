import { describe, expect, it } from 'vitest';
import { CHART_SAMPLES, SAMPLE_MS, SPREAD_SCALE, readLorenzSnapshot } from './readout';

describe('lorenz readout', () => {
  it('reads spread, flow and regime', () => {
    const reading = readLorenzSnapshot(() => ({ spread: 12.5, flow: 143, regime: 'chaos' }));
    expect(reading).toEqual({ spread: 12.5, flow: 143, regime: 'chaos' });
  });

  it('falls back to safe values for bad fields', () => {
    const reading = readLorenzSnapshot(() => ({
      spread: 'wide',
      flow: Number.NaN,
      regime: 'unknown',
    }));
    expect(reading).toEqual({ spread: 0, flow: 0, regime: 'settling' });
  });

  it('clamps negative numbers and keeps known regimes', () => {
    expect(readLorenzSnapshot(() => ({ spread: -1, flow: -5, regime: 'origin' }))).toEqual({
      spread: 0,
      flow: 0,
      regime: 'origin',
    });
    expect(readLorenzSnapshot(() => ({ regime: 'settling' })).regime).toBe('settling');
    expect(SPREAD_SCALE).toBeGreaterThanOrEqual(40);
  });

  it('samples six seconds of history at eight samples per second', () => {
    expect(CHART_SAMPLES * SAMPLE_MS).toBe(6000);
    expect(SAMPLE_MS).toBe(125);
  });
});
