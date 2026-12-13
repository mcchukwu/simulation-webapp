import type { AmbientProfile } from '../contract';
import { createAudioContext, startAmbient, type AmbientGraph } from './ambient';
import { getMuted, subscribeToMute } from './mute';
import { dBToGain, MASTER_VOLUME_DB } from './prefs';
import { playSfx, type SfxKind } from './sfx';

/** Interaction sounds sit above the ambient bed but still under the master. */
const SFX_VOLUME_DB = -8;

let context: AudioContext | null = null;
let master: GainNode | null = null;
let ambientBus: GainNode | null = null;
let effectBus: GainNode | null = null;
let ambient: AmbientGraph | null = null;
let profile: AmbientProfile | null = null;
let energy = 0;
let listening = false;
let lastMuted = getMuted();

function applyMute(): void {
  if (!context || !master) {
    lastMuted = getMuted();
    return;
  }
  const muted = getMuted();
  master.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.04);
  if (lastMuted && !muted && effectBus) {
    playSfx(context, effectBus, 'toggle');
  }
  lastMuted = muted;
}

/** One context for the whole app, created inside the first gesture that asks for sound. */
function ensureAudio(): void {
  if (typeof window === 'undefined') return;

  if (!context) {
    const next = createAudioContext();
    if (!next) return;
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

    lastMuted = getMuted();
    subscribeToMute(applyMute);
  }

  if (context.state === 'suspended') {
    void context.resume().catch(() => {
      // A browser that refuses to resume stays silent; the next gesture can try again.
    });
  }

  if (profile && profile !== 'none' && ambientBus && !ambient) {
    ambient = startAmbient(context, ambientBus, profile, energy);
  }
}

function onFirstGesture(): void {
  window.removeEventListener('pointerdown', onFirstGesture, { capture: true });
  window.removeEventListener('keydown', onFirstGesture, { capture: true });
  listening = false;
  ensureAudio();
}

function listenForGesture(): void {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  window.addEventListener('pointerdown', onFirstGesture, { capture: true, once: true });
  window.addEventListener('keydown', onFirstGesture, { capture: true, once: true });
}

/** Called by the stage when its simulation declares an ambient profile. */
export function setProfile(next: AmbientProfile | null): void {
  if (next === profile) return;
  profile = next;

  if (!next || next === 'none') {
    energy = 0;
    ambient?.stop();
    ambient = null;
    return;
  }

  if (context && ambientBus) {
    if (context.state === 'suspended') {
      void context.resume().catch(() => {});
    }
    ambient?.stop();
    ambient = startAmbient(context, ambientBus, next, energy);
  } else {
    listenForGesture();
  }
}

/** Fades the current profile out without closing the shared context. */
export function stopAmbient(): void {
  profile = null;
  energy = 0;
  ambient?.stop();
  ambient = null;
}

/** The host pushes instance.energy() here every few frames. */
export function setIntensity(value: number): void {
  energy = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  ambient?.setIntensity(energy);
}

/** Short interaction sound. Transport clicks call this from a real gesture. */
export function play(kind: SfxKind): void {
  if (typeof window === 'undefined' || getMuted()) return;
  if (!context) {
    ensureAudio();
  }
  if (context && effectBus) {
    playSfx(context, effectBus, kind);
  }
}

/** One stable sink the stage and the host share. */
export const soundBus = { setProfile, stopAmbient, setIntensity, play };
