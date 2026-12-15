import { describe, expect, it } from 'vitest';
import { AMBIENT_PROFILES, type AmbientProfile } from '../contract';
import { ambientMix } from './ambient';
import { VOICES } from './ambient.voices';

const AUDIBLE = AMBIENT_PROFILES.filter((profile) => profile !== 'none');
const ENERGY_STEPS = 32;

describe('ambient mix', () => {
  it('is bounded for every profile and any energy', () => {
    for (const profile of AMBIENT_PROFILES) {
      for (const energy of [-1, 0, 0.25, 0.5, 0.75, 1, 2, Number.NaN, Infinity]) {
        const mix = ambientMix(profile, energy);
        expect(Number.isFinite(mix.cutoff)).toBe(true);
        expect(Number.isFinite(mix.gain)).toBe(true);
        expect(mix.cutoff).toBeGreaterThanOrEqual(0);
        expect(mix.cutoff).toBeLessThanOrEqual(4000);
        expect(mix.gain).toBeGreaterThanOrEqual(0);
        expect(mix.gain).toBeLessThanOrEqual(1);
      }
    }
  });

  it('raises cutoff and gain as the simulation gets busier', () => {
    for (const profile of AUDIBLE) {
      const quiet = ambientMix(profile, 0);
      let previous = quiet;
      for (let step = 1; step <= ENERGY_STEPS; step += 1) {
        const next = ambientMix(profile, step / ENERGY_STEPS);
        expect(next.cutoff).toBeGreaterThanOrEqual(previous.cutoff);
        expect(next.gain).toBeGreaterThanOrEqual(previous.gain);
        previous = next;
      }
      expect(previous.cutoff).toBeGreaterThan(quiet.cutoff);
      expect(previous.gain).toBeGreaterThan(quiet.gain);
    }
  });

  it('keeps none silent', () => {
    for (const energy of [0, 0.5, 1]) {
      expect(ambientMix('none', energy)).toEqual({ cutoff: 0, gain: 0 });
    }
  });

  it('gives every audible profile a mid-band voice laptop speakers can reproduce', () => {
    for (const profile of AUDIBLE) {
      const voice = VOICES[profile];
      const tonePresence = voice.oscillators.some(
        (tone) => tone.frequency >= 200 && tone.gain >= 0.08,
      );
      const noisePresence =
        voice.noise !== undefined && voice.noise.frequency >= 500 && voice.noise.gain >= 0.3;

      expect(tonePresence || noisePresence, `${profile} needs content above 200 Hz`).toBe(true);
    }
  });

  it('clamps energy and falls back for bad values', () => {
    for (const profile of AUDIBLE) {
      expect(ambientMix(profile, 4)).toEqual(ambientMix(profile, 1));
      expect(ambientMix(profile, Number.NaN)).toEqual(ambientMix(profile, 0));
      expect(ambientMix(profile as AmbientProfile, -2)).toEqual(ambientMix(profile, 0));
    }
  });
});
