import { describe, expect, it } from 'vitest';
import { makeRng } from '../../../engine/rng';
import {
  MAX_SPEED,
  MIN_SPEED,
  WORLD_LIMIT,
  createFlock,
  fillFromFlock,
  stepFlock,
  type FlockParams,
  type FlockState,
} from './model';

const DT = 1 / 60;
const PARAMS: FlockParams = {
  separation: 1.5,
  alignment: 1,
  cohesion: 1.2,
  pointerMode: 'predator',
};

function run(state: FlockState, steps: number, params: FlockParams = PARAMS): void {
  for (let index = 0; index < steps; index += 1) {
    stepFlock(state, DT, params, null);
  }
}

function distance(state: FlockState, index: number): number {
  return Math.hypot(
    state.positions[index * 3]!,
    state.positions[index * 3 + 1]!,
    state.positions[index * 3 + 2]!,
  );
}

function centreOf(
  state: FlockState,
  from: number,
  to: number,
): { x: number; y: number; z: number } {
  let x = 0;
  let y = 0;
  let z = 0;
  for (let index = from; index < to; index += 1) {
    x += state.positions[index * 3]!;
    y += state.positions[index * 3 + 1]!;
    z += state.positions[index * 3 + 2]!;
  }
  const count = Math.max(1, to - from);
  return { x: x / count, y: y / count, z: z / count };
}

function spread(state: FlockState): number {
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let index = 0; index < state.count; index += 1) {
    cx += state.positions[index * 3]!;
    cy += state.positions[index * 3 + 1]!;
    cz += state.positions[index * 3 + 2]!;
  }
  cx /= state.count;
  cy /= state.count;
  cz /= state.count;

  let total = 0;
  for (let index = 0; index < state.count; index += 1) {
    total += Math.hypot(
      state.positions[index * 3]! - cx,
      state.positions[index * 3 + 1]! - cy,
      state.positions[index * 3 + 2]! - cz,
    );
  }
  return total / state.count;
}

describe('flocking model', () => {
  it('keeps every state finite', () => {
    const state = createFlock(200, makeRng(3));
    run(state, 900, { separation: 5, alignment: 5, cohesion: 5, pointerMode: 'predator' });
    for (let index = 0; index < state.count * 3; index += 1) {
      expect(Number.isFinite(state.positions[index])).toBe(true);
      expect(Number.isFinite(state.velocities[index])).toBe(true);
    }
  });

  it('holds every speed between the limits', () => {
    const state = createFlock(200, makeRng(5));
    run(state, 900);
    for (let index = 0; index < state.count; index += 1) {
      const speed = Math.hypot(
        state.velocities[index * 3]!,
        state.velocities[index * 3 + 1]!,
        state.velocities[index * 3 + 2]!,
      );
      expect(speed).toBeGreaterThanOrEqual(MIN_SPEED - 1e-3);
      expect(speed).toBeLessThanOrEqual(MAX_SPEED + 1e-3);
    }
  });

  it('keeps every agent inside the world', () => {
    const state = createFlock(200, makeRng(9));
    run(state, 1800);
    for (let index = 0; index < state.count; index += 1) {
      expect(distance(state, index)).toBeLessThanOrEqual(WORLD_LIMIT + 1e-3);
    }
  });

  it('repeats from the same seed', () => {
    const first = createFlock(120, makeRng(42));
    const second = createFlock(120, makeRng(42));
    run(first, 240);
    run(second, 240);
    expect(Array.from(first.positions)).toEqual(Array.from(second.positions));
    expect(Array.from(first.velocities)).toEqual(Array.from(second.velocities));
  });

  it('pushes nearby agents away from a predator', () => {
    const pushed = createFlock(40, makeRng(13));
    const idle = createFlock(40, makeRng(13));
    for (const state of [pushed, idle]) {
      for (let index = 0; index < state.count; index += 1) {
        const angle = (index / state.count) * Math.PI * 2;
        state.positions[index * 3] = Math.cos(angle) * 4;
        state.positions[index * 3 + 1] = Math.sin(angle) * 4;
        state.positions[index * 3 + 2] = 0;
      }
      state.velocities.fill(0);
    }

    const weights: FlockParams = {
      separation: 0,
      alignment: 0,
      cohesion: 0,
      pointerMode: 'predator',
    };
    for (let index = 0; index < 45; index += 1) {
      stepFlock(pushed, DT, weights, { x: 0, y: 0, z: 0 });
      stepFlock(idle, DT, weights, null);
    }

    for (let index = 0; index < pushed.count; index += 1) {
      expect(distance(pushed, index)).toBeGreaterThan(distance(idle, index) + 1);
    }
  });

  it('places newly visible boids inside the flock', () => {
    const state = createFlock(100, makeRng(29));
    for (let index = 0; index < 50; index += 1) {
      state.positions[index * 3] += 15;
    }
    const oldCentre = centreOf(state, 0, 50);
    fillFromFlock(state, 50, 100, 50, makeRng(31));
    const newCentre = centreOf(state, 50, 100);

    expect(
      Math.hypot(newCentre.x - oldCentre.x, newCentre.y - oldCentre.y, newCentre.z - oldCentre.z),
    ).toBeLessThan(3);
    for (let index = 50; index < 100; index += 1) {
      const speed = Math.hypot(
        state.velocities[index * 3]!,
        state.velocities[index * 3 + 1]!,
        state.velocities[index * 3 + 2]!,
      );
      expect(speed).toBeGreaterThanOrEqual(MIN_SPEED - 1e-3);
      expect(speed).toBeLessThanOrEqual(MAX_SPEED + 1e-3);
    }
  });

  it('lets strong cohesion hold a tighter flock', () => {
    const loose = createFlock(300, makeRng(21));
    const tight = createFlock(300, makeRng(21));
    const looseParams = { ...PARAMS, cohesion: 0 };
    const tightParams = { ...PARAMS, cohesion: 6 };
    run(loose, 900, looseParams);
    run(tight, 900, tightParams);

    expect(spread(tight)).toBeLessThan(spread(loose));
  });
});
