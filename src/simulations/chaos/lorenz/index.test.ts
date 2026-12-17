import { describe, expect, it } from 'vitest';
import { makeRng } from '../../../engine/rng';
import {
  createTrajectories,
  energy,
  meanSpeed,
  regime,
  speed,
  spread,
  step,
  type LorenzParams,
  type Vec3,
} from './model';

const CLASSIC: LorenzParams = { sigma: 10, rho: 28, beta: 8 / 3 };
// sqrt(beta * (rho - 1)) for the classic parameters.
const FIXED_POINTS: Vec3[] = [
  { x: 8.48528137423857, y: 8.48528137423857, z: 27 },
  { x: -8.48528137423857, y: -8.48528137423857, z: 27 },
];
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
    const points = FIXED_POINTS;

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
    const [point] = FIXED_POINTS;
    expect(point).toBeDefined();
    expect(energy(point!, CLASSIC)).toBeCloseTo(0, 12);
    expect(speed(point!, CLASSIC)).toBeCloseTo(0, 9);

    const moving = { x: 1, y: 1, z: 1 };
    expect(energy(moving, CLASSIC)).toBeGreaterThan(0);
    expect(energy(moving, CLASSIC)).toBeLessThan(1);
  });

  it('classifies origin, settling and chaos regimes from the threshold', () => {
    expect(regime({ sigma: 10, rho: 0.5, beta: 8 / 3 })).toBe('origin');
    expect(regime({ sigma: 10, rho: 20, beta: 8 / 3 })).toBe('settling');
    expect(regime(CLASSIC)).toBe('chaos');
    // For sigma = 10, beta = 8/3 the Hopf threshold is 10 * 15.667 / 6.333 = 24.7368.
    expect(regime({ sigma: 10, rho: 24.7, beta: 8 / 3 })).toBe('settling');
    expect(regime({ sigma: 10, rho: 24.8, beta: 8 / 3 })).toBe('chaos');
    expect(regime({ sigma: 1, rho: 28, beta: 8 / 3 })).toBe('settling');
  });

  it('measures the widest pair distance and mean flow speed', () => {
    const points: Vec3[] = [
      { x: 0, y: 0, z: 0 },
      { x: 3, y: 4, z: 0 },
      { x: 1, y: 0, z: 0 },
    ];
    expect(spread(points)).toBeCloseTo(5, 12);
    expect(spread([points[0]!, points[0]!])).toBe(0);
    expect(spread([])).toBe(0);
    expect(meanSpeed(FIXED_POINTS, CLASSIC)).toBeCloseTo(0, 6);
    expect(meanSpeed([{ x: 1, y: 1, z: 1 }], CLASSIC)).toBeCloseTo(
      speed({ x: 1, y: 1, z: 1 }, CLASSIC),
      12,
    );
    expect(meanSpeed([], CLASSIC)).toBe(0);
  });
});
