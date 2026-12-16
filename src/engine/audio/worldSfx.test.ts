import { describe, expect, it } from 'vitest';
import { WORLD_SFX_SPECS, renderWorldSfx, type WorldSfxKind } from './worldSfx';

const RATE = 48_000;
const KINDS = Object.keys(WORLD_SFX_SPECS) as WorldSfxKind[];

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

function roughness(samples: Float32Array): number {
  let total = 0;
  for (let index = 1; index < samples.length; index += 1) {
    const diff = (samples[index] ?? 0) - (samples[index - 1] ?? 0);
    total += diff * diff;
  }
  return Math.sqrt(total / Math.max(1, samples.length - 1));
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
    for (const kind of KINDS) {
      const samples = renderWorldSfx(kind, RATE);
      expect(samples[0], kind).toBe(0);
      expect(samples[samples.length - 1], kind).toBe(0);
      expect(Math.abs(mean(samples)), kind).toBeLessThan(0.005);
    }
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

  it('keeps every world sound short, audible and deterministic', () => {
    for (const kind of KINDS) {
      const spec = WORLD_SFX_SPECS[kind];
      const samples = renderWorldSfx(kind, RATE);
      expect(samples.length, kind).toBe(Math.round(spec.duration * RATE));
      expect(spec.duration, kind).toBeGreaterThanOrEqual(0.15);
      expect(spec.duration, kind).toBeLessThanOrEqual(0.8);
      expect(peak(samples), kind).toBeGreaterThan(0.05);
      expect(peak(samples), kind).toBeLessThan(0.9);
      expect(Array.from(renderWorldSfx(kind, RATE)), kind).toEqual(Array.from(samples));
    }
  });

  it('gives each scene event its own character', () => {
    const horn = renderWorldSfx('horn', RATE);
    const wing = renderWorldSfx('wing', RATE);
    const flutter = renderWorldSfx('flutter', RATE);
    const drop = renderWorldSfx('drop', RATE);
    const launch = renderWorldSfx('launch', RATE);
    const impact = renderWorldSfx('impact', RATE);

    expect(toneMagnitude(wing, 196, 0.04, 0.25)).toBeGreaterThan(
      toneMagnitude(wing, 70, 0.04, 0.25) * 3,
    );
    expect(toneMagnitude(drop, 760, 0.01, 0.15)).toBeGreaterThan(
      toneMagnitude(drop, 300, 0.01, 0.15) * 3,
    );
    expect(toneMagnitude(launch, 90, 0.05, 0.35)).toBeGreaterThan(
      toneMagnitude(launch, 400, 0.05, 0.35) * 2,
    );
    expect(toneMagnitude(impact, 70, 0.01, 0.2)).toBeGreaterThan(
      toneMagnitude(impact, 400, 0.01, 0.2) * 2,
    );
    expect(roughness(flutter)).toBeGreaterThan(roughness(horn) * 2);
    expect(specTonesDistinct()).toBe(true);
  });
});

function specTonesDistinct(): boolean {
  const pairs = KINDS.map(
    (kind) => `${WORLD_SFX_SPECS[kind].tones[0]}-${WORLD_SFX_SPECS[kind].tones[1]}`,
  );
  return new Set(pairs).size === pairs.length;
}
