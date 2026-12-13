import { readStoredMute, storeMute } from './prefs';

let current: boolean | null = null;
const listeners = new Set<() => void>();

export function getMuted(): boolean {
  if (current === null) {
    current = typeof window === 'undefined' ? false : readStoredMute(window.localStorage);
  }
  return current;
}

export function subscribeToMute(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** One store keeps the header, the stage bar and the M key in step. */
export function setMuted(muted: boolean): void {
  if (getMuted() === muted) {
    return;
  }
  current = muted;
  if (typeof window !== 'undefined') {
    storeMute(window.localStorage, muted);
  }
  for (const listener of listeners) {
    listener();
  }
}

export function toggleMute(): void {
  setMuted(!getMuted());
}
