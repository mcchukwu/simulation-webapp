import { useSyncExternalStore } from 'react';
import { getMuted, subscribeToMute } from '../engine/audio/mute';

/** Mute is shared by the site header, the stage bar and the M key. */
export function useMuted() {
  return useSyncExternalStore(subscribeToMute, getMuted);
}
