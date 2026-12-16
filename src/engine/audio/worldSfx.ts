import { activeRms } from './sfx';

export const WORLD_SFX_SPECS = {
  horn: {
    duration: 0.26,
    tones: [400, 500] as const,
    attack: 0.012,
    release: 0.05,
  },
} as const;

export type WorldSfxKind = keyof typeof WORLD_SFX_SPECS;

const TARGET_ACTIVE_RMS = 0.09;
const HARMONICS = [1, 0.32, 0.16] as const;

function hornWave(phase: number): number {
  return (
    (Math.sin(phase) * HARMONICS[0] +
      Math.sin(3 * phase) * HARMONICS[1] +
      Math.sin(5 * phase) * HARMONICS[2]) /
    (HARMONICS[0] + HARMONICS[1] + HARMONICS[2])
  );
}

/**
 * Renders a two-tone car horn. Like the UI cues it is pure samples, so duration,
 * loudness, edges and the two partials are testable without an AudioContext.
 */
export function renderWorldSfx(kind: WorldSfxKind, sampleRate: number): Float32Array {
  const spec = WORLD_SFX_SPECS[kind];
  const rate = Number.isFinite(sampleRate) && sampleRate > 0 ? sampleRate : 48_000;
  const length = Math.max(1, Math.round(spec.duration * rate));
  const samples = new Float32Array(length);

  for (let index = 0; index < length; index += 1) {
    const time = index / rate;
    const attack = Math.min(1, time / spec.attack);
    const release = Math.min(1, Math.max(0, (spec.duration - time) / spec.release));
    const tone =
      0.55 * hornWave(2 * Math.PI * spec.tones[0] * time) +
      0.45 * hornWave(2 * Math.PI * spec.tones[1] * time);
    samples[index] = attack * release * tone;
  }

  let total = 0;
  for (const sample of samples) {
    total += sample;
  }
  const offset = total / length;
  for (let index = 0; index < length; index += 1) {
    samples[index] = (samples[index] ?? 0) - offset;
  }

  const level = activeRms(samples);
  if (level > 1e-6) {
    const scale = TARGET_ACTIVE_RMS / level;
    for (let index = 0; index < length; index += 1) {
      samples[index] = Math.max(-0.95, Math.min(0.95, (samples[index] ?? 0) * scale));
    }
  }

  samples[0] = 0;
  samples[length - 1] = 0;
  return samples;
}

const buffers = new WeakMap<BaseAudioContext, Map<WorldSfxKind, AudioBuffer>>();

function bufferFor(context: BaseAudioContext, kind: WorldSfxKind): AudioBuffer {
  let byKind = buffers.get(context);
  if (!byKind) {
    byKind = new Map();
    buffers.set(context, byKind);
  }
  const cached = byKind.get(kind);
  if (cached) return cached;
  const samples = renderWorldSfx(kind, context.sampleRate);
  const buffer = context.createBuffer(1, samples.length, context.sampleRate);
  buffer.getChannelData(0).set(samples);
  byKind.set(kind, buffer);
  return buffer;
}

/** Plays one world event through the caller's effect bus. */
export function playWorldSfxSample(
  context: BaseAudioContext,
  destination: AudioNode,
  kind: WorldSfxKind,
): void {
  const source = context.createBufferSource();
  source.buffer = bufferFor(context, kind);
  source.connect(destination);
  source.onended = () => source.disconnect();
  source.start();
}
