import type { FlockState } from './model';
import { STARTLE_IMPULSE, WORLD_LIMIT } from './tuning';

/** Magnitude of the mean unit velocity: 1 is one direction, 0 is a scatter. */
export function polarisation(state: FlockState, active: number = state.count): number {
  const count = Math.min(state.count, Math.max(0, Math.floor(active)));
  if (count === 0) return 0;
  let sx = 0;
  let sy = 0;
  let sz = 0;
  for (let index = 0; index < count; index += 1) {
    const vx = state.velocities[index * 3]!;
    const vy = state.velocities[index * 3 + 1]!;
    const vz = state.velocities[index * 3 + 2]!;
    const speed = Math.sqrt(vx * vx + vy * vy + vz * vz);
    if (speed < 1e-9) continue;
    sx += vx / speed;
    sy += vy / speed;
    sz += vz / speed;
  }
  return Math.min(1, Math.sqrt(sx * sx + sy * sy + sz * sz) / count);
}

/** Average distance from the flock's centre. */
export function spread(state: FlockState, active: number = state.count): number {
  const count = Math.min(state.count, Math.max(0, Math.floor(active)));
  if (count === 0) return 0;
  const { positions } = state;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let index = 0; index < count; index += 1) {
    cx += positions[index * 3]!;
    cy += positions[index * 3 + 1]!;
    cz += positions[index * 3 + 2]!;
  }
  cx /= count;
  cy /= count;
  cz /= count;
  let total = 0;
  for (let index = 0; index < count; index += 1) {
    total += Math.hypot(
      positions[index * 3]! - cx,
      positions[index * 3 + 1]! - cy,
      positions[index * 3 + 2]! - cz,
    );
  }
  return total / count;
}

/** Adds a radial impulse away from a point, or from the flock's centre. */
export function startle(
  state: FlockState,
  active: number,
  origin: { x: number; y: number; z: number } | null = null,
  strength: number = STARTLE_IMPULSE,
): { x: number; y: number; z: number } {
  const count = Math.min(state.count, Math.max(0, Math.floor(active)));
  let ox = origin?.x ?? 0;
  let oy = origin?.y ?? 0;
  let oz = origin?.z ?? 0;
  if (origin === null && count > 0) {
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let index = 0; index < count; index += 1) {
      cx += state.positions[index * 3]!;
      cy += state.positions[index * 3 + 1]!;
      cz += state.positions[index * 3 + 2]!;
    }
    ox = cx / count;
    oy = cy / count;
    oz = cz / count;
  }
  for (let index = 0; index < count; index += 1) {
    const i = index * 3;
    let dx = state.positions[i]! - ox;
    let dy = state.positions[i + 1]! - oy;
    let dz = state.positions[i + 2]! - oz;
    let distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (distance < 1e-6) {
      dx = 1;
      dy = 0;
      dz = 0;
      distance = 1;
    }
    const falloff = Math.max(0.35, 1 - distance / (WORLD_LIMIT * 1.5));
    const impulse = (strength * falloff) / distance;
    state.velocities[i] = state.velocities[i]! + dx * impulse;
    state.velocities[i + 1] = state.velocities[i + 1]! + dy * impulse;
    state.velocities[i + 2] = state.velocities[i + 2]! + dz * impulse;
  }
  return { x: ox, y: oy, z: oz };
}
