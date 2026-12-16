import { getMuted, setMuted, subscribeToMute } from './mute';
import { dBToGain, MASTER_VOLUME_DB } from './prefs';
import { playSfx as playSample, type SfxKind } from './sfx';
import { playWorldSfxSample, type WorldSfxKind } from './worldSfx';

/** Interaction sounds sit above the ambient bed but still under the master. */
const SFX_VOLUME_DB = -4;

export interface AudioBus {
  context: AudioContext;
  ambientBus: GainNode;
  effectBus: GainNode;
}

let context: AudioContext | null = null;
let master: GainNode | null = null;
let ambientBus: GainNode | null = null;
let effectBus: GainNode | null = null;
let subscribed = false;

function createAudioContext(): AudioContext | null {
  const Constructor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Constructor ? new Constructor() : null;
}

function applyMute(): void {
  if (!context || !master) return;
  master.gain.setTargetAtTime(getMuted() ? 0 : 1, context.currentTime, 0.04);
}

/** One context for the whole app, created inside the first gesture that asks for sound. */
export function ensureAudioContext(): AudioBus | null {
  if (typeof window === 'undefined') return null;

  if (!context) {
    const next = createAudioContext();
    if (!next) return null;
    context = next;

    master = context.createGain();
    master.gain.value = getMuted() ? 0 : 1;
    master.connect(context.destination);

    ambientBus = context.createGain();
    ambientBus.gain.value = dBToGain(MASTER_VOLUME_DB);
    ambientBus.connect(master);

    effectBus = context.createGain();
    effectBus.gain.value = dBToGain(SFX_VOLUME_DB);
    effectBus.connect(master);

    if (!subscribed) {
      subscribeToMute(applyMute);
      subscribed = true;
    }
  }

  if (context.state === 'suspended') {
    void context.resume().catch(() => {
      // A browser that refuses to resume stays silent; the next gesture can try again.
    });
  }

  return { context, ambientBus: ambientBus!, effectBus: effectBus! };
}

export function hasAudioContext(): boolean {
  return context !== null;
}

/** Plays one short interaction sound through the effect bus. */
export function playSfx(kind: SfxKind): void {
  if (typeof window === 'undefined' || getMuted()) return;
  const bus = ensureAudioContext();
  if (bus) playSample(bus.context, bus.effectBus, kind);
}

/**
 * Plays a simulation event on the effect bus. Unlike interaction cues it never
 * creates the context, so automatic world events cannot start audio before a gesture.
 */
export function playWorldSfx(kind: WorldSfxKind): void {
  if (typeof window === 'undefined' || getMuted() || !hasAudioContext()) return;
  const bus = ensureAudioContext();
  if (bus) playWorldSfxSample(bus.context, bus.effectBus, kind);
}

/** Mute toggle with audible feedback in both directions. */
export function toggleSound(): void {
  if (typeof window === 'undefined') return;
  if (getMuted()) {
    setMuted(false);
    const bus = ensureAudioContext();
    if (bus) playSample(bus.context, bus.effectBus, 'toggle');
    return;
  }

  const bus = ensureAudioContext();
  if (bus) playSample(bus.context, bus.effectBus, 'toggle');
  setMuted(true);
}
