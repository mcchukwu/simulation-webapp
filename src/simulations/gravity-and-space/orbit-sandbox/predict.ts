import { EARTH_RADIUS, radius, stepOrbit, type OrbitState } from './model';

export const PREDICT_MAX_RADIUS = 7;
export const PREDICT_MAX_STEPS = 900;

/** Integrates a copy of the launch state for the aiming preview, as flat x,z pairs. */
export function predictPath(
  initial: OrbitState,
  dt: number,
  maxSteps = PREDICT_MAX_STEPS,
): number[] {
  const state: OrbitState = { ...initial };
  const points: number[] = [state.x, state.z];
  for (let step = 0; step < maxSteps; step += 1) {
    stepOrbit(state, dt);
    points.push(state.x, state.z);
    const r = radius(state);
    if (r <= EARTH_RADIUS || r > PREDICT_MAX_RADIUS) break;
  }
  return points;
}
