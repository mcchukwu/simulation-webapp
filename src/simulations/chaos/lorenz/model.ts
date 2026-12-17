/**
 * The Lorenz system: three coupled equations that turn a smooth flow into
 * chaos. sigma and rho shape the flow, beta sets how fast z decays.
 */
export interface LorenzParams {
  sigma: number;
  rho: number;
  beta: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const CLASSIC_PARAMS: LorenzParams = { sigma: 10, rho: 28, beta: 8 / 3 };

/** Speed at which the energy signal is half way to its ceiling. */
const ENERGY_SCALE = 100;

/**
 * One RK4 step. Written with local numbers so the update path allocates
 * nothing, however many trajectories run at once.
 */
export function step(point: Vec3, dt: number, params: LorenzParams): void {
  const { sigma, rho, beta } = params;
  const { x, y, z } = point;

  const k1x = sigma * (y - x);
  const k1y = x * (rho - z) - y;
  const k1z = x * y - beta * z;

  const x2 = x + (dt / 2) * k1x;
  const y2 = y + (dt / 2) * k1y;
  const z2 = z + (dt / 2) * k1z;
  const k2x = sigma * (y2 - x2);
  const k2y = x2 * (rho - z2) - y2;
  const k2z = x2 * y2 - beta * z2;

  const x3 = x + (dt / 2) * k2x;
  const y3 = y + (dt / 2) * k2y;
  const z3 = z + (dt / 2) * k2z;
  const k3x = sigma * (y3 - x3);
  const k3y = x3 * (rho - z3) - y3;
  const k3z = x3 * y3 - beta * z3;

  const x4 = x + dt * k3x;
  const y4 = y + dt * k3y;
  const z4 = z + dt * k3z;
  const k4x = sigma * (y4 - x4);
  const k4y = x4 * (rho - z4) - y4;
  const k4z = x4 * y4 - beta * z4;

  const scale = dt / 6;
  point.x = x + scale * (k1x + 2 * k2x + 2 * k3x + k4x);
  point.y = y + scale * (k1y + 2 * k2y + 2 * k3y + k4y);
  point.z = z + scale * (k1z + 2 * k2z + 2 * k3z + k4z);
}

/**
 * Trajectories that start within `separation` of each other. The random start
 * makes reset(seed) visible: a new seed moves the whole bundle.
 */
export function createTrajectories(rng: () => number, count = 6, separation = 1e-3): Vec3[] {
  const base = {
    x: 1 + (rng() - 0.5) * 0.4,
    y: 1 + (rng() - 0.5) * 0.4,
    z: 1 + (rng() - 0.5) * 0.4,
  };

  return Array.from({ length: count }, (_, index) => ({
    x: base.x,
    y: base.y,
    z: base.z + index * separation,
  }));
}

/** Magnitude of the flow at a point, in units per second. */
export function speed(point: Vec3, params: LorenzParams): number {
  const dx = params.sigma * (point.y - point.x);
  const dy = point.x * (params.rho - point.z) - point.y;
  const dz = point.x * point.y - params.beta * point.z;
  return Math.hypot(dx, dy, dz);
}

/** Speed mapped smoothly into 0..1, so a quiet scene is quiet in the sound too. */
export function energy(point: Vec3, params: LorenzParams): number {
  return Math.tanh(speed(point, params) / ENERGY_SCALE);
}

export type LorenzRegime = 'origin' | 'settling' | 'chaos';

/** Which attractor the parameters are heading for, from the linear stability test. */
export function regime(params: LorenzParams): LorenzRegime {
  if (params.rho < 1) return 'origin';
  if (params.sigma <= params.beta + 1) return 'settling';
  const threshold =
    (params.sigma * (params.sigma + params.beta + 3)) / (params.sigma - params.beta - 1);
  return params.rho > threshold ? 'chaos' : 'settling';
}

/** Widest pair distance between trajectories, a live measure of divergence. */
export function spread(points: readonly Vec3[]): number {
  let widest = 0;
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      const a = points[i]!;
      const b = points[j]!;
      const distance = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      if (distance > widest) widest = distance;
    }
  }
  return widest;
}

export function meanSpeed(points: readonly Vec3[], params: LorenzParams): number {
  if (points.length === 0) return 0;
  let total = 0;
  for (const point of points) total += speed(point, params);
  return total / points.length;
}
