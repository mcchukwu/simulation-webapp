import type { PerspectiveCamera } from 'three';
import { playWorldSfx } from '../../../engine/audio/context';
import type { BoidField } from './boidsMesh';
import { startle } from './metrics';
import type { FlockState, Predator } from './model';
import type { StartleRing } from './startleRing';

const SFX_COOLDOWN = 0.35;

export interface ScareController {
  scare(origin: Predator | null): void;
  update(dt: number): void;
  reset(): void;
  readonly startles: number;
}

/** Applies a startle, draws its ring and plays the flutter cue without stacking sounds. */
export function createScareController(
  state: FlockState,
  getActive: () => number,
  field: BoidField,
  ring: StartleRing,
  camera: PerspectiveCamera,
): ScareController {
  let startles = 0;
  let cooldown = 0;

  return {
    scare(origin) {
      const active = getActive();
      const at = startle(state, active, origin);
      ring.trigger(at.x, at.y, at.z, camera.quaternion);
      field.refresh(state, active);
      startles += 1;
      if (cooldown <= 0) {
        playWorldSfx('flutter');
        cooldown = SFX_COOLDOWN;
      }
    },
    update(dt) {
      cooldown = Math.max(0, cooldown - dt);
    },
    reset() {
      startles = 0;
      ring.reset();
    },
    get startles() {
      return startles;
    },
  };
}
