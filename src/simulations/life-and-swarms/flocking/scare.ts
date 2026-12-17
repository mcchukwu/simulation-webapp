import type { PerspectiveCamera } from 'three';
import type { BoidField } from './boidsMesh';
import { startle } from './metrics';
import type { FlockState, Predator } from './model';
import type { StartleRing } from './startleRing';

export interface ScareController {
  scare(origin: Predator | null): void;
  reset(): void;
  readonly startles: number;
}

/** Applies a startle and draws its shock ring. */
export function createScareController(
  state: FlockState,
  getActive: () => number,
  field: BoidField,
  ring: StartleRing,
  camera: PerspectiveCamera,
): ScareController {
  let startles = 0;

  return {
    scare(origin) {
      const active = getActive();
      const at = startle(state, active, origin);
      ring.trigger(at.x, at.y, at.z, camera.quaternion);
      field.refresh(state, active);
      startles += 1;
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
