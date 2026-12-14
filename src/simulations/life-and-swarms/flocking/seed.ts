import type { FlockState } from './model';
import { MAX_SPEED, MIN_SPEED, START_RADIUS } from './tuning';

/** Fills the state with a loose ball of agents, each already at flying speed. */
export function seedFlock(state: FlockState, rng: () => number): void {
  const { count, positions, velocities } = state;
  for (let index = 0; index < count; index += 1) {
    const radius = START_RADIUS * Math.cbrt(rng());
    const cosTheta = rng() * 2 - 1;
    const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
    const phi = rng() * Math.PI * 2;
    positions[index * 3] = radius * sinTheta * Math.cos(phi);
    positions[index * 3 + 1] = radius * sinTheta * Math.sin(phi);
    positions[index * 3 + 2] = radius * cosTheta;

    const speed = MIN_SPEED + rng() * (MAX_SPEED - MIN_SPEED);
    const vcos = rng() * 2 - 1;
    const vsin = Math.sqrt(1 - vcos * vcos);
    const vphi = rng() * Math.PI * 2;
    velocities[index * 3] = speed * vsin * Math.cos(vphi);
    velocities[index * 3 + 1] = speed * vsin * Math.sin(vphi);
    velocities[index * 3 + 2] = speed * vcos;
  }
}

/**
 * Places newly visible boids inside the current flock instead of leaving them
 * where the seed put them. Used when a quality step shows more of the flock.
 */
export function fillFromFlock(
  state: FlockState,
  from: number,
  to: number,
  sources: number,
  rng: () => number,
): void {
  const end = Math.min(to, state.count);
  const sourceCount = Math.min(sources, state.count);
  if (sourceCount <= 0) return;
  const { positions, velocities } = state;

  for (let index = Math.max(0, from); index < end; index += 1) {
    const source = Math.floor(rng() * sourceCount);
    const j = index * 3;
    const k = source * 3;
    positions[j] = positions[k]! + (rng() * 2 - 1) * 1.5;
    positions[j + 1] = positions[k + 1]! + (rng() * 2 - 1) * 1.5;
    positions[j + 2] = positions[k + 2]! + (rng() * 2 - 1) * 1.5;
    velocities[j] = velocities[k]!;
    velocities[j + 1] = velocities[k + 1]!;
    velocities[j + 2] = velocities[k + 2]!;
  }
}
