export interface SfxSpec {
  /** Seconds. */
  duration: number;
  /** Glide start and end in hertz. */
  start: number;
  end: number;
  /** Exponential decay rate. */
  decay: number;
  /** Weight of the second harmonic. */
  harmonic: number;
  /** Weight of the deterministic noise layer. */
  noise: number;
}

/**
 * Three small parameter objects. Each is rendered to samples by one pure
 * function, so duration, peak, clicks and loudness are testable without a browser.
 */
export const SFX_SPECS = {
  tap: { duration: 0.09, start: 920, end: 720, decay: 26, harmonic: 0.3, noise: 0.03 },
  nav: { duration: 0.14, start: 540, end: 900, decay: 15, harmonic: 0.35, noise: 0.02 },
  toggle: { duration: 0.12, start: 420, end: 760, decay: 18, harmonic: 0.3, noise: 0.02 },
  reset: { duration: 0.28, start: 720, end: 220, decay: 9, harmonic: 0.4, noise: 0.04 },
} satisfies Record<string, SfxSpec>;

export type SfxKind = keyof typeof SFX_SPECS;

export const SFX_KINDS = Object.keys(SFX_SPECS) as SfxKind[];

/** The first quarter carries the attack and is used to compare loudness. */
const ACTIVE_FRACTION = 0.25;
const TARGET_ACTIVE_RMS = 0.1;
const EDGE_FADE_SECONDS = 0.002;

function seedFor(kind: SfxKind): number {
  let seed = 0x9e3779b9;
  for (const letter of kind) {
    seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619) >>> 0;
  }
  return seed;
}

/** RMS over the attack of a sound, the part a listener reads as its level. */
export function activeRms(samples: Float32Array, fraction = ACTIVE_FRACTION): number {
  const count = Math.max(1, Math.round(samples.length * fraction));
  let sum = 0;
  for (let index = 0; index < count; index += 1) {
    const sample = samples[index] ?? 0;
    sum += sample * sample;
  }
  return Math.sqrt(sum / count);
}

/**
 * Renders one interaction sound. The wave is a short gliding tone with a quiet
 * noise layer, faded at both ends so it cannot click. Every kind is normalised
 * to the same active loudness.
 */
export function renderSfx(kind: SfxKind, sampleRate: number): Float32Array {
  const spec = SFX_SPECS[kind];
  const rate = Number.isFinite(sampleRate) && sampleRate > 0 ? sampleRate : 48_000;
  const length = Math.max(1, Math.round(spec.duration * rate));
  const samples = new Float32Array(length);
  const fade = Math.max(1, Math.round(rate * EDGE_FADE_SECONDS));
  const harmonicScale = 1 / (1 + spec.harmonic);

  let phase = 0;
  let noiseSeed = seedFor(kind);
  for (let index = 0; index < length; index += 1) {
    const time = index / rate;
    const progress = index / Math.max(1, length - 1);
    phase += (2 * Math.PI * (spec.start + (spec.end - spec.start) * progress)) / rate;

    noiseSeed = (Math.imul(noiseSeed, 1664525) + 1013904223) >>> 0;
    const noise = (noiseSeed / 0xffffffff) * 2 - 1;

    const envelope = Math.exp(-spec.decay * time);
    const edge = Math.min(1, index / fade, (length - 1 - index) / fade);
    const tone = (Math.sin(phase) + spec.harmonic * Math.sin(2 * phase)) * harmonicScale;
    samples[index] = envelope * edge * (tone + noise * spec.noise);
  }

  let total = 0;
  for (const sample of samples) {
    total += sample;
  }
  const offset = total / length;
  if (Math.abs(offset) > 1e-6) {
    for (let index = 0; index < length; index += 1) {
      samples[index] = (samples[index] ?? 0) - offset;
    }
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

const buffers = new WeakMap<BaseAudioContext, Map<SfxKind, AudioBuffer>>();

function bufferFor(context: BaseAudioContext, kind: SfxKind): AudioBuffer {
  let byKind = buffers.get(context);
  if (!byKind) {
    byKind = new Map();
    buffers.set(context, byKind);
  }
  const cached = byKind.get(kind);
  if (cached) return cached;

  const samples = renderSfx(kind, context.sampleRate);
  const buffer = context.createBuffer(1, samples.length, context.sampleRate);
  buffer.getChannelData(0).set(samples);
  byKind.set(kind, buffer);
  return buffer;
}

/** Plays one short sound through the caller's effect bus. */
export function playSfx(context: BaseAudioContext, destination: AudioNode, kind: SfxKind): void {
  const source = context.createBufferSource();
  source.buffer = bufferFor(context, kind);
  source.connect(destination);
  source.onended = () => source.disconnect();
  source.start();
}
