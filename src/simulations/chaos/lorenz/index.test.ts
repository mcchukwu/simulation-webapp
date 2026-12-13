import { describe, expect, it } from 'vitest';
import { makeRng } from '../../../engine/rng';
import { createTrajectories, energy, speed, step, type LorenzParams, type Vec3 } from './model';

const CLASSIC: LorenzParams = { sigma: 10, rho: 28, beta: 8 / 3 };
const STEP = 1 / 60;

function advance(trajectories: Vec3[], seconds: number, params: LorenzParams): void {
  const steps = Math.round(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    for (const point of trajectories) {
      step(point, STEP, params);
    }
  }
}

function distance(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** The two symmetric equilibria, derived from the equations rather than the app. */
function fixedPoints(params: LorenzParams): Vec3[] {
  if (params.rho <= 1) return [];
  const radius = Math.sqrt(params.beta * (params.rho - 1));
  const z = params.rho - 1;
  return [
    { x: radius, y: radius, z },
    { x: -radius, y: -radius, z },
  ];
}

describe('lorenz model', () => {
  it('decays every trajectory to the origin when rho is below one', () => {
    const params: LorenzParams = { sigma: 10, rho: 0.5, beta: 8 / 3 };
    const trajectories = createTrajectories(makeRng(11));

    advance(trajectories, 120, params);

    for (const point of trajectories) {
      expect(Math.hypot(point.x, point.y, point.z)).toBeLessThan(1e-3);
    }
  });

  it('has the known fixed points above rho one', () => {
    const points = fixedPoints(CLASSIC);

    expect(points).toHaveLength(2);
    expect(points[0]!.x).toBeCloseTo(8.485281, 5);
    expect(points[0]!.y).toBeCloseTo(8.485281, 5);
    expect(points[0]!.z).toBe(27);
    expect(points[1]!.x).toBeCloseTo(-8.485281, 5);
    expect(points[1]!.y).toBeCloseTo(-8.485281, 5);
    expect(points[1]!.z).toBe(27);

    for (const point of points) {
      const at = speed(point, CLASSIC);
      expect(at).toBeCloseTo(0, 9);
    }
  });

  it('has no fixed points at or below rho one', () => {
    expect(fixedPoints({ sigma: 10, rho: 1, beta: 8 / 3 })).toEqual([]);
    expect(fixedPoints({ sigma: 10, rho: 0.5, beta: 8 / 3 })).toEqual([]);
  });

  it('keeps every trajectory bounded on the classic attractor', () => {
    const trajectories = createTrajectories(makeRng(5));

    advance(trajectories, 30, CLASSIC);

    for (const point of trajectories) {
      expect(Number.isFinite(point.x + point.y + point.z)).toBe(true);
      expect(Math.abs(point.x)).toBeLessThan(30);
      expect(Math.abs(point.y)).toBeLessThan(30);
      expect(point.z).toBeGreaterThan(-1);
      expect(point.z).toBeLessThan(60);
    }
  });

  it('gives the same state for the same seed', () => {
    const first = createTrajectories(makeRng(7));
    const second = createTrajectories(makeRng(7));

    advance(first, 10, CLASSIC);
    advance(second, 10, CLASSIC);

    first.forEach((point, index) => {
      expect(point.x).toBeCloseTo(second[index]!.x, 9);
      expect(point.y).toBeCloseTo(second[index]!.y, 9);
      expect(point.z).toBeCloseTo(second[index]!.z, 9);
    });
  });

  it('separates trajectories that start a thousandth apart', () => {
    const trajectories = createTrajectories(makeRng(3), 2, 1e-3);
    expect(distance(trajectories[0]!, trajectories[1]!)).toBeCloseTo(1e-3, 6);

    advance(trajectories, 20, CLASSIC);

    expect(distance(trajectories[0]!, trajectories[1]!)).toBeGreaterThan(5);
  });

  it('reports normalised speed between zero and one', () => {
    const [point] = fixedPoints(CLASSIC);
    expect(point).toBeDefined();
    expect(energy(point!, CLASSIC)).toBeCloseTo(0, 12);
    expect(speed(point!, CLASSIC)).toBeCloseTo(0, 9);

    const moving = { x: 1, y: 1, z: 1 };
    expect(energy(moving, CLASSIC)).toBeGreaterThan(0);
    expect(energy(moving, CLASSIC)).toBeLessThan(1);
  });
});
