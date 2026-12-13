import { describe, expect, it } from 'vitest';
import { SFX_KINDS, SFX_SPECS, activeRms, renderSfx } from './sfx';

const RATE = 48_000;

function peak(samples: Float32Array): number {
  let value = 0;
  for (const sample of samples) {
    value = Math.max(value, Math.abs(sample));
  }
  return value;
}

function mean(samples: Float32Array): number {
  let total = 0;
  for (const sample of samples) {
    total += sample;
  }
  return total / samples.length;
}

function decibels(value: number): number {
  return 20 * Math.log10(value);
}

describe('interaction sounds', () => {
  for (const kind of SFX_KINDS) {
    describe(kind, () => {
      const samples = renderSfx(kind, RATE);

      it('has the duration from its spec', () => {
        expect(samples.length).toBe(Math.round(SFX_SPECS[kind].duration * RATE));
      });

      it('peaks below clipping', () => {
        expect(peak(samples)).toBeLessThan(0.9);
      });

      it('starts and ends in silence', () => {
        expect(samples[0]).toBe(0);
        expect(samples[samples.length - 1]).toBe(0);
      });

      it('has no DC offset', () => {
        expect(Math.abs(mean(samples))).toBeLessThan(0.005);
      });
    });
  }

  it('is deterministic', () => {
    for (const kind of SFX_KINDS) {
      expect(Array.from(renderSfx(kind, RATE))).toEqual(Array.from(renderSfx(kind, RATE)));
    }
  });

  it('keeps the set within 2 dB of each other', () => {
    const levels = SFX_KINDS.map((kind) => decibels(activeRms(renderSfx(kind, RATE))));
    expect(Math.max(...levels) - Math.min(...levels)).toBeLessThan(2);
  });
});
