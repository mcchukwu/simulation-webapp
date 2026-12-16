import { describe, expect, it } from 'vitest';
import { WORLD_SFX_SPECS, renderWorldSfx } from './worldSfx';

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

function toneMagnitude(
  samples: Float32Array,
  frequency: number,
  start: number,
  end: number,
): number {
  let real = 0;
  let imaginary = 0;
  let count = 0;
  const first = Math.round(start * RATE);
  const last = Math.round(end * RATE);
  for (let index = first; index < last && index < samples.length; index += 1) {
    const angle = (2 * Math.PI * frequency * index) / RATE;
    const sample = samples[index] ?? 0;
    real += sample * Math.cos(angle);
    imaginary += sample * Math.sin(angle);
    count += 1;
  }
  return Math.hypot(real, imaginary) / Math.max(1, count);
}

describe('world event sounds', () => {
  it('keeps the horn short and audible', () => {
    const horn = renderWorldSfx('horn', RATE);
    expect(horn.length).toBe(Math.round(WORLD_SFX_SPECS.horn.duration * RATE));
    expect(WORLD_SFX_SPECS.horn.duration).toBeGreaterThanOrEqual(0.15);
    expect(WORLD_SFX_SPECS.horn.duration).toBeLessThanOrEqual(0.4);
    expect(peak(horn)).toBeGreaterThan(0.05);
    expect(peak(horn)).toBeLessThan(0.9);
  });

  it('starts and ends in silence with no DC offset', () => {
    const horn = renderWorldSfx('horn', RATE);
    expect(horn[0]).toBe(0);
    expect(horn[horn.length - 1]).toBe(0);
    expect(Math.abs(mean(horn))).toBeLessThan(0.005);
  });

  it('carries both car-horn tones rather than a single beep', () => {
    const horn = renderWorldSfx('horn', RATE);
    const low = toneMagnitude(horn, WORLD_SFX_SPECS.horn.tones[0], 0.05, 0.2);
    const high = toneMagnitude(horn, WORLD_SFX_SPECS.horn.tones[1], 0.05, 0.2);
    const off = toneMagnitude(horn, 620, 0.05, 0.2);
    expect(low).toBeGreaterThan(off * 4);
    expect(high).toBeGreaterThan(off * 4);
    expect(high).toBeGreaterThan(low * 0.4);
  });

  it('is deterministic', () => {
    expect(Array.from(renderWorldSfx('horn', RATE))).toEqual(
      Array.from(renderWorldSfx('horn', RATE)),
    );
  });
});
