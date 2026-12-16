export type OrbitStatus = 'orbit' | 'escape' | 'impact';

export interface OrbitState {
  x: number;
  z: number;
  vx: number;
  vz: number;
}

/** Geometric units: one length unit is Earth's radius and mu is one. */
export const EARTH_RADIUS = 1;
export const LAUNCH_RADIUS = 1.35;

export const EARTH_RADIUS_KM = 6371;
export const EARTH_GM_KM3_S2 = 398600.4418;
export const SPEED_UNIT_KM_S = Math.sqrt(EARTH_GM_KM3_S2 / EARTH_RADIUS_KM);
const TIME_UNIT_S = EARTH_RADIUS_KM / SPEED_UNIT_KM_S;
export const TIME_UNIT_MIN = TIME_UNIT_S / 60;

/** Physical seconds per real second. A low orbit takes about 13 seconds to circle. */
export const TIME_SCALE = 600;
export const GEOMETRIC_PER_SECOND = TIME_SCALE / TIME_UNIT_S;

export function launchState(speed: number, directionDeg: number): OrbitState {
  const angle = (directionDeg * Math.PI) / 180;
  return {
    x: LAUNCH_RADIUS,
    z: 0,
    vx: speed * Math.sin(angle),
    vz: speed * Math.cos(angle),
  };
}

export function radius(state: OrbitState): number {
  return Math.hypot(state.x, state.z);
}

export function speed(state: OrbitState): number {
  return Math.hypot(state.vx, state.vz);
}

export function specificEnergy(state: OrbitState): number {
  const r = radius(state);
  return 0.5 * (state.vx * state.vx + state.vz * state.vz) - 1 / r;
}

export function angularMomentum(state: OrbitState): number {
  return state.x * state.vz - state.z * state.vx;
}

export function circularSpeed(r: number): number {
  return Math.sqrt(1 / r);
}

export function escapeSpeed(r: number): number {
  return Math.sqrt(2 / r);
}

export function visVivaSpeed(r: number, semiMajor: number): number {
  return Math.sqrt(Math.max(0, 2 / r - 1 / semiMajor));
}

export function semiMajorAxis(state: OrbitState): number {
  const energy = specificEnergy(state);
  return energy < 0 ? -1 / (2 * energy) : Infinity;
}

export function orbitalPeriod(state: OrbitState): number {
  const a = semiMajorAxis(state);
  return Number.isFinite(a) ? 2 * Math.PI * Math.sqrt(a * a * a) : Infinity;
}

/** Velocity Verlet step for a fixed central mass. */
export function stepOrbit(state: OrbitState, dt: number): void {
  const { x, z } = state;
  const r2 = x * x + z * z;
  const r = Math.sqrt(r2);
  const ax = -x / (r2 * r);
  const az = -z / (r2 * r);
  const nx = x + state.vx * dt + 0.5 * ax * dt * dt;
  const nz = z + state.vz * dt + 0.5 * az * dt * dt;
  const n2 = nx * nx + nz * nz;
  const nr = Math.sqrt(n2);
  const nax = -nx / (n2 * nr);
  const naz = -nz / (n2 * nr);
  state.vx += 0.5 * (ax + nax) * dt;
  state.vz += 0.5 * (az + naz) * dt;
  state.x = nx;
  state.z = nz;
}

export function orbitStatus(state: OrbitState, impacted: boolean): OrbitStatus {
  if (impacted) return 'impact';
  return specificEnergy(state) >= 0 ? 'escape' : 'orbit';
}

/** Radius of the circular orbit for a given launch speed, or zero when unbound. */
export function circularRadius(state: OrbitState): number {
  const energy = specificEnergy(state);
  const h = angularMomentum(state);
  if (energy >= 0) return 0;
  return h === 0 ? 0 : (-h * h) / (2 * energy);
}

export function periodMinutes(state: OrbitState): number {
  const period = orbitalPeriod(state);
  return Number.isFinite(period) ? period * TIME_UNIT_MIN : 0;
}
