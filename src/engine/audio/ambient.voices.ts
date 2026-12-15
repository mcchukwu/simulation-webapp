import type { AmbientProfile } from '../contract';

export interface VoiceSpec {
  filterType: BiquadFilterType;
  filterQ: number;
  oscillators: { frequency: number; type: OscillatorType; gain: number; detune?: number }[];
  noise?: { type: BiquadFilterType; frequency: number; q: number; gain: number };
  lfo: { rate: number; depth: number };
}

/**
 * Each profile is a small synth patch: tonal voices and shaped noise through
 * one moving low-pass. No samples are downloaded.
 */
export const VOICES: Record<Exclude<AmbientProfile, 'none'>, VoiceSpec> = {
  space: {
    filterType: 'lowpass',
    filterQ: 0.8,
    oscillators: [
      { frequency: 55, type: 'sine', gain: 0.55 },
      { frequency: 82.5, type: 'sine', gain: 0.3, detune: 4 },
      { frequency: 110, type: 'triangle', gain: 0.12 },
      { frequency: 220, type: 'triangle', gain: 0.16 },
      { frequency: 330, type: 'triangle', gain: 0.07 },
    ],
    noise: { type: 'bandpass', frequency: 520, q: 0.7, gain: 0.16 },
    lfo: { rate: 0.04, depth: 90 },
  },
  water: {
    filterType: 'lowpass',
    filterQ: 0.6,
    oscillators: [
      { frequency: 110, type: 'sine', gain: 0.12 },
      { frequency: 165, type: 'sine', gain: 0.06, detune: -5 },
    ],
    noise: { type: 'bandpass', frequency: 900, q: 0.9, gain: 0.55 },
    lfo: { rate: 0.07, depth: 250 },
  },
  wind: {
    filterType: 'lowpass',
    filterQ: 0.7,
    oscillators: [{ frequency: 90, type: 'sine', gain: 0.08 }],
    noise: { type: 'bandpass', frequency: 1400, q: 0.5, gain: 0.7 },
    lfo: { rate: 0.055, depth: 220 },
  },
  electric: {
    filterType: 'lowpass',
    filterQ: 1.1,
    oscillators: [
      { frequency: 60, type: 'sawtooth', gain: 0.16 },
      { frequency: 120, type: 'sine', gain: 0.09 },
      { frequency: 180, type: 'triangle', gain: 0.05 },
      { frequency: 240, type: 'triangle', gain: 0.09 },
    ],
    noise: { type: 'highpass', frequency: 2200, q: 0.6, gain: 0.18 },
    lfo: { rate: 0.11, depth: 260 },
  },
  swarm: {
    filterType: 'lowpass',
    filterQ: 1,
    oscillators: [
      { frequency: 220, type: 'sine', gain: 0.09 },
      { frequency: 330, type: 'sine', gain: 0.06 },
    ],
    noise: { type: 'bandpass', frequency: 2000, q: 1.4, gain: 0.4 },
    lfo: { rate: 0.32, depth: 350 },
  },
};
