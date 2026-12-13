import type { AmbientProfile } from '../engine/contract';

/**
 * The ambient bed belongs to the running simulation: it starts when the stage
 * is ready and playing, and stops whenever the simulation pauses. This keeps
 * the sound honest, so a paused scene is silent instead of droning at the
 * last sampled energy.
 */
export function ambientAction(
  profile: AmbientProfile | null | undefined,
  ready: boolean,
  playing: boolean,
): 'start' | 'stop' {
  if (ready && playing && profile && profile !== 'none') {
    return 'start';
  }
  return 'stop';
}
