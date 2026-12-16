import { describe, expect, it } from 'vitest';
import {
  EARTH_RADIUS,
  LAUNCH_RADIUS,
  circularSpeed,
  launchState,
  radius,
  stepOrbit,
  type OrbitState,
} from './model';
import { PREDICT_MAX_RADIUS, predictPath } from './predict';

describe('orbit trajectory prediction', () => {
  it('starts at the launch point and matches the integrator step for step', () => {
    const initial = launchState(circularSpeed(LAUNCH_RADIUS) * 0.94, 0);
    const dt = 0.01;
    const points = predictPath(initial, dt, 200);
    expect(points.slice(0, 2)).toEqual([initial.x, initial.z]);
    expect(points.length).toBe(201 * 2);

    const state: OrbitState = { ...initial };
    for (let step = 1; step <= 200; step += 1) {
      stepOrbit(state, dt);
      expect(points[step * 2]).toBeCloseTo(state.x, 10);
      expect(points[step * 2 + 1]).toBeCloseTo(state.z, 10);
    }
  });

  it('does not mutate the initial state', () => {
    const initial = launchState(circularSpeed(LAUNCH_RADIUS), 0);
    const before = { ...initial };
    predictPath(initial, 0.01, 50);
    expect(initial).toEqual(before);
  });

  it('stops at the surface for a shot that cannot orbit', () => {
    const initial = launchState(circularSpeed(LAUNCH_RADIUS) * 0.5, 0);
    const points = predictPath(initial, 0.01, 5000);
    const lastX = points[points.length - 2]!;
    const lastZ = points[points.length - 1]!;
    expect(Math.hypot(lastX, lastZ)).toBeLessThanOrEqual(EARTH_RADIUS);
    expect(points.length).toBeLessThan(5000 * 2 + 2);
  });

  it('stops once an escaping shot leaves the frame', () => {
    const initial = launchState(1.4, 0);
    const points = predictPath(initial, 0.02, 5000);
    const lastX = points[points.length - 2]!;
    const lastZ = points[points.length - 1]!;
    expect(Math.hypot(lastX, lastZ)).toBeGreaterThan(PREDICT_MAX_RADIUS);
    expect(points.length).toBeLessThan(5000 * 2 + 2);
    expect(radius(initial)).toBeLessThan(PREDICT_MAX_RADIUS);
  });
});
