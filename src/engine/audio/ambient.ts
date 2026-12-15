import type { AmbientProfile } from '../contract';
import { VOICES } from './ambient.voices';

export interface AmbientMix {
  /** Low-pass cutoff in hertz. */
  cutoff: number;
  /** Linear level before the shared master gain. */
  gain: number;
}

interface MixBounds {
  cutoff: readonly [number, number];
  gain: readonly [number, number];
}

const MIX: Record<AmbientProfile, MixBounds> = {
  space: { cutoff: [240, 1100], gain: [0.45, 1] },
  water: { cutoff: [400, 2200], gain: [0.35, 1] },
  wind: { cutoff: [350, 2400], gain: [0.3, 1] },
  electric: { cutoff: [600, 2800], gain: [0.4, 1] },
  swarm: { cutoff: [800, 3200], gain: [0.35, 1] },
  none: { cutoff: [0, 0], gain: [0, 0] },
};

/**
 * Maps a simulation's energy to the ambient filter and level. Every profile
 * rises with energy, so a faster scene sounds brighter and fuller.
 */
export function ambientMix(profile: AmbientProfile, energy: number): AmbientMix {
  const bounds = MIX[profile] ?? MIX.none;
  const amount = Number.isFinite(energy) ? Math.min(1, Math.max(0, energy)) : 0;
  return {
    cutoff: bounds.cutoff[0] + (bounds.cutoff[1] - bounds.cutoff[0]) * amount,
    gain: bounds.gain[0] + (bounds.gain[1] - bounds.gain[0]) * amount,
  };
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(context: BaseAudioContext): AudioBuffer {
  const cached = noiseBuffers.get(context);
  if (cached) return cached;

  const length = Math.max(1, Math.round(context.sampleRate * 2));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) {
    channel[index] = Math.random() * 2 - 1;
  }
  noiseBuffers.set(context, buffer);
  return buffer;
}

export interface AmbientGraph {
  /** Energy is clamped to 0..1; changes ramp instead of stepping. */
  setIntensity(energy: number): void;
  /** Fades out and releases the graph. Safe to call more than once. */
  stop(): void;
}

/** Builds and starts one ambient profile on the shared context. */
export function startAmbient(
  context: BaseAudioContext,
  destination: AudioNode,
  profile: AmbientProfile,
  energy: number,
): AmbientGraph | null {
  if (profile === 'none') return null;
  const voice = VOICES[profile];
  const mix = ambientMix(profile, energy);

  const filter = context.createBiquadFilter();
  filter.type = voice.filterType;
  filter.Q.value = voice.filterQ;
  filter.frequency.value = mix.cutoff;

  const level = context.createGain();
  level.gain.value = 0;
  filter.connect(level);
  level.connect(destination);

  const sources: AudioScheduledSourceNode[] = [];

  for (const tone of voice.oscillators) {
    const oscillator = context.createOscillator();
    oscillator.type = tone.type;
    oscillator.frequency.value = tone.frequency;
    oscillator.detune.value = tone.detune ?? 0;
    const gain = context.createGain();
    gain.gain.value = tone.gain;
    oscillator.connect(gain);
    gain.connect(filter);
    sources.push(oscillator);
  }

  if (voice.noise) {
    const noise = context.createBufferSource();
    noise.buffer = noiseBuffer(context);
    noise.loop = true;
    const band = context.createBiquadFilter();
    band.type = voice.noise.type;
    band.frequency.value = voice.noise.frequency;
    band.Q.value = voice.noise.q;
    const gain = context.createGain();
    gain.gain.value = voice.noise.gain;
    noise.connect(band);
    band.connect(gain);
    gain.connect(filter);
    sources.push(noise);
  }

  const lfo = context.createOscillator();
  lfo.frequency.value = voice.lfo.rate;
  const lfoDepth = context.createGain();
  lfoDepth.gain.value = voice.lfo.depth;
  lfo.connect(lfoDepth);
  lfoDepth.connect(filter.frequency);
  sources.push(lfo);

  const now = context.currentTime;
  for (const source of sources) {
    source.start(now);
  }
  level.gain.setValueAtTime(0, now);
  level.gain.linearRampToValueAtTime(mix.gain, now + 1.2);

  let stopped = false;

  return {
    setIntensity(next: number): void {
      if (stopped) return;
      const target = ambientMix(profile, next);
      const at = context.currentTime;
      filter.frequency.setTargetAtTime(target.cutoff, at, 0.2);
      level.gain.cancelScheduledValues(at);
      level.gain.setTargetAtTime(target.gain, at, 0.25);
    },

    stop(): void {
      if (stopped) return;
      stopped = true;
      const at = context.currentTime;
      level.gain.cancelScheduledValues(at);
      level.gain.setTargetAtTime(0, at, 0.2);
      const end = at + 1;
      for (const source of sources) {
        try {
          source.stop(end);
        } catch {
          // A source that never started, or already stopped, needs no second stop.
        }
      }
      window.setTimeout(() => {
        for (const source of sources) {
          source.disconnect();
        }
        filter.disconnect();
        level.disconnect();
      }, 1200);
    },
  };
}

/** The shared context is created only when a gesture asks for sound. */
export function createAudioContext(): AudioContext | null {
  const Constructor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Constructor ? new Constructor() : null;
}
