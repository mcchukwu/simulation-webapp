import { describe, expect, it } from 'vitest';
import { makeRng } from '../../../engine/rng';
import { polarisation, spread, startle } from './metrics';
import {
  MAX_SPEED,
  MIN_SPEED,
  createFlock,
  stepFlock,
  type FlockParams,
  type FlockState,
} from './model';

const DT = 1 / 60;
const ZERO_WEIGHTS: FlockParams = {
  separation: 0,
  alignment: 0,
  cohesion: 0,
  pointerMode: 'predator',
};

function ringState(count: number): FlockState {
  const state = createFlock(count, makeRng(17));
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    const x = Math.cos(angle) * 4;
    const y = Math.sin(angle) * 4;
    state.positions[index * 3] = x;
    state.positions[index * 3 + 1] = y;
    state.positions[index * 3 + 2] = 0;
    state.velocities[index * 3] = -y;
    state.velocities[index * 3 + 1] = x;
    state.velocities[index * 3 + 2] = 0;
  }
  return state;
}

function averageRadius(state: FlockState, count: number): number {
  let total = 0;
  for (let index = 0; index < count; index += 1) {
    total += Math.hypot(
      state.positions[index * 3]!,
      state.positions[index * 3 + 1]!,
      state.positions[index * 3 + 2]!,
    );
  }
  return total / count;
}

describe('flock metrics and startle', () => {
  it('measures order from unit velocities', () => {
    const state = createFlock(4, makeRng(1));
    const set = (index: number, x: number, y: number) => {
      state.velocities[index * 3] = x;
      state.velocities[index * 3 + 1] = y;
      state.velocities[index * 3 + 2] = 0;
    };
    for (let index = 0; index < 4; index += 1) set(index, 5, 0);
    expect(polarisation(state, 4)).toBeCloseTo(1, 12);
    set(3, -7, 0);
    expect(polarisation(state, 4)).toBeCloseTo(0.5, 12);
    set(2, -5, 0);
    expect(polarisation(state, 4)).toBeCloseTo(0, 12);
    set(0, 5, 0);
    set(1, 0, 7);
    expect(polarisation(state, 2)).toBeCloseTo(Math.SQRT1_2, 12);
    expect(polarisation(state, 0)).toBe(0);
  });

  it('measures average spread from the centre', () => {
    const state = createFlock(4, makeRng(2));
    const corners = [
      [2, 0, 0],
      [-2, 0, 0],
      [0, 2, 0],
      [0, -2, 0],
    ];
    corners.forEach(([x, y, z], index) => {
      state.positions[index * 3] = x!;
      state.positions[index * 3 + 1] = y!;
      state.positions[index * 3 + 2] = z!;
    });
    expect(spread(state, 4)).toBeCloseTo(2, 12);
    expect(spread(state, 1)).toBe(0);
    expect(spread(state, 0)).toBe(0);
  });

  it('pushes the flock outward from the startled point', () => {
    const startled = ringState(40);
    const origin = { x: 8, y: 0, z: 0 };
    startle(startled, 40, origin);
    for (let index = 0; index < 40; index += 1) {
      const px = startled.positions[index * 3]! - origin.x;
      const py = startled.positions[index * 3 + 1]! - origin.y;
      const pz = startled.positions[index * 3 + 2]! - origin.z;
      const vx = startled.velocities[index * 3]!;
      const vy = startled.velocities[index * 3 + 1]!;
      const vz = startled.velocities[index * 3 + 2]!;
      expect(px * vx + py * vy + pz * vz).toBeGreaterThan(0);
    }

    const radial = ringState(40);
    const before = averageRadius(radial, 40);
    const calm = ringState(40);
    startle(radial, 40, null);
    for (let step = 0; step < 20; step += 1) {
      stepFlock(radial, DT, ZERO_WEIGHTS, null, 40);
      stepFlock(calm, DT, ZERO_WEIGHTS, null, 40);
    }
    expect(averageRadius(radial, 40)).toBeGreaterThan(before + 1);
    expect(averageRadius(radial, 40)).toBeGreaterThan(averageRadius(calm, 40) + 1);
    for (let index = 0; index < 40; index += 1) {
      const speed = Math.hypot(
        radial.velocities[index * 3]!,
        radial.velocities[index * 3 + 1]!,
        radial.velocities[index * 3 + 2]!,
      );
      expect(speed).toBeGreaterThanOrEqual(MIN_SPEED - 1e-3);
      expect(speed).toBeLessThanOrEqual(MAX_SPEED + 1e-3);
    }
  });
});
