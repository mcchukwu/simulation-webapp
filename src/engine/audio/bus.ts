import type { AmbientProfile } from '../contract';
import { startAmbient, type AmbientGraph } from './ambient';
import { ensureAudioContext, hasAudioContext } from './context';

let ambient: AmbientGraph | null = null;
let profile: AmbientProfile | null = null;
let energy = 0;
let listening = false;

function ensureAudio(): void {
  const bus = ensureAudioContext();
  if (!bus) return;
  if (profile && profile !== 'none' && !ambient) {
    ambient = startAmbient(bus.context, bus.ambientBus, profile, energy);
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

  if (hasAudioContext()) {
    ambient?.stop();
    ambient = null;
    ensureAudio();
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

/** One stable sink the stage and the host share. */
export const soundBus = { setProfile, stopAmbient, setIntensity };
