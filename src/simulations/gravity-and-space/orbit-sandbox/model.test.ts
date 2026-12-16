import { describe, expect, it } from 'vitest';
import {
  EARTH_RADIUS,
  EARTH_RADIUS_KM,
  LAUNCH_RADIUS,
  SPEED_UNIT_KM_S,
  TIME_UNIT_MIN,
  angularMomentum,
  circularSpeed,
  escapeSpeed,
  launchState,
  orbitStatus,
  orbitalPeriod,
  radius,
  semiMajorAxis,
  specificEnergy,
  speed,
  stepOrbit,
  visVivaSpeed,
  type OrbitState,
} from './model';

function circle(speed: number): OrbitState {
  return launchState(speed, 0);
}

describe('orbit sandbox model', () => {
  it('matches Earth surface circular and escape speeds from known constants', () => {
    expect(EARTH_RADIUS_KM).toBe(6371);
    expect(speed(launchState(1, 0))).toBeCloseTo(1, 12);
    // Circular speed at r = 1 Earth radius is 7.91 km/s, escape is 11.19 km/s.
    expect(SPEED_UNIT_KM_S).toBeCloseTo(7.91, 2);
    expect(escapeSpeed(1) * SPEED_UNIT_KM_S).toBeCloseTo(11.19, 1);
    expect(escapeSpeed(1)).toBeCloseTo(Math.SQRT2, 12);
    const launchPeriod = orbitalPeriod(circle(circularSpeed(LAUNCH_RADIUS)));
    expect(launchPeriod * TIME_UNIT_MIN).toBeCloseTo(132.3, 0);
    expect((LAUNCH_RADIUS - EARTH_RADIUS) * EARTH_RADIUS_KM).toBeCloseTo(2230, 0);
  });

  it('aims a launch from the prograde tangent by degrees', () => {
    const prograde = launchState(0.8, 0);
    expect(prograde.x).toBe(LAUNCH_RADIUS);
    expect(prograde.z).toBe(0);
    expect(prograde.vx).toBeCloseTo(0, 12);
    expect(prograde.vz).toBeCloseTo(0.8, 12);

    const outward = launchState(0.8, 90);
    expect(outward.vx).toBeCloseTo(0.8, 12);
    expect(outward.vz).toBeCloseTo(0, 12);

    const inward = launchState(0.8, -90);
    expect(inward.vx).toBeCloseTo(-0.8, 12);
    expect(inward.vz).toBeCloseTo(0, 12);
  });

  it('satisfies vis-viva for a known ellipse', () => {
    const state: OrbitState = { x: 1.5, z: 0, vx: 0, vz: visVivaSpeed(1.5, 2) };
    expect(state.vz).toBeCloseTo(Math.sqrt(5 / 6), 12);
    expect(specificEnergy(state)).toBeCloseTo(-0.25, 12);
    expect(semiMajorAxis(state)).toBeCloseTo(2, 12);
    expect(angularMomentum(state)).toBeCloseTo(1.5 * Math.sqrt(5 / 6), 12);
  });

  it('keeps a circular orbit round and returns after one period', () => {
    const r0 = LAUNCH_RADIUS;
    const state = circle(circularSpeed(r0));
    const period = orbitalPeriod(state);
    expect(period).toBeCloseTo(2 * Math.PI * Math.sqrt(r0 ** 3), 10);
    const energy0 = specificEnergy(state);
    const momentum0 = angularMomentum(state);
    const dt = 0.001;
    const steps = Math.round(period / dt);
    let min = Infinity;
    let max = 0;
    for (let step = 0; step < steps; step += 1) {
      stepOrbit(state, dt);
      const r = radius(state);
      min = Math.min(min, r);
      max = Math.max(max, r);
    }
    expect(max - min).toBeLessThan(1e-3);
    expect(Math.hypot(state.x - r0, state.z)).toBeLessThan(1e-2);
    expect(specificEnergy(state)).toBeCloseTo(energy0, 8);
    expect(angularMomentum(state)).toBeCloseTo(momentum0, 10);
  });

  it('conserves energy and angular momentum on an eccentric orbit', () => {
    const state = circle(circularSpeed(LAUNCH_RADIUS) * 0.94);
    const energy0 = specificEnergy(state);
    const momentum0 = angularMomentum(state);
    for (let step = 0; step < 10_000; step += 1) stepOrbit(state, 0.001);
    expect(Math.abs(specificEnergy(state) - energy0)).toBeLessThan(1e-6);
    expect(Math.abs(angularMomentum(state) - momentum0)).toBeLessThan(1e-8);
  });

  it('puts apogee at launch and reaches the calculated perigee', () => {
    const k = 0.94;
    const state = circle(circularSpeed(LAUNCH_RADIUS) * k);
    const perigee = (LAUNCH_RADIUS * k * k) / (2 - k * k);
    const period = orbitalPeriod(state);
    const dt = 0.001;
    const steps = Math.round(period / dt);
    let min = Infinity;
    let max = 0;
    for (let step = 0; step < steps; step += 1) {
      stepOrbit(state, dt);
      const r = radius(state);
      min = Math.min(min, r);
      max = Math.max(max, r);
    }
    expect(max).toBeCloseTo(LAUNCH_RADIUS, 2);
    expect(min).toBeCloseTo(perigee, 2);
    expect(min).toBeGreaterThan(EARTH_RADIUS);
  });

  it('separates circular, escape and impact states', () => {
    const circular = circle(circularSpeed(LAUNCH_RADIUS));
    expect(specificEnergy(circular)).toBeLessThan(0);
    expect(orbitStatus(circular, false)).toBe('orbit');
    expect(semiMajorAxis(circular)).toBeCloseTo(LAUNCH_RADIUS, 12);

    const escape = circle(escapeSpeed(LAUNCH_RADIUS));
    expect(specificEnergy(escape)).toBeCloseTo(0, 12);
    expect(orbitStatus(escape, false)).toBe('escape');
    expect(semiMajorAxis(escape)).toBe(Infinity);
    expect(orbitalPeriod(escape)).toBe(Infinity);
    expect(orbitStatus(circle(escapeSpeed(LAUNCH_RADIUS) * 1.05), false)).toBe('escape');

    expect(orbitStatus(circular, true)).toBe('impact');

    const low = circle(circularSpeed(LAUNCH_RADIUS) * 0.5);
    const perigee = 2 * semiMajorAxis(low) - LAUNCH_RADIUS;
    expect(perigee).toBeLessThan(EARTH_RADIUS);
  });
});
