import type { NeighbourSums } from './neighbours';
import {
  BOUNDARY_FORCE,
  FOOD_FORCE,
  FOOD_RADIUS,
  MAX_FORCE,
  MAX_SPEED,
  PREDATOR_FORCE,
  PREDATOR_RADIUS,
  SEPARATION_GAIN,
  SEPARATION_MAX,
  SOFT_LIMIT,
  WORLD_LIMIT,
} from './tuning';

export type PointerMode = 'predator' | 'food';

export interface FlockParams {
  separation: number;
  alignment: number;
  cohesion: number;
  pointerMode: PointerMode;
}

export interface Predator {
  x: number;
  y: number;
  z: number;
}

export interface Steering {
  x: number;
  y: number;
  z: number;
}

const steering: Steering = { x: 0, y: 0, z: 0 };

/** Adds one weighted steering force: turn toward dir at full speed, capped, then scaled. */
function addSteer(
  dirX: number,
  dirY: number,
  dirZ: number,
  vx: number,
  vy: number,
  vz: number,
  weight: number,
): void {
  const length = Math.sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ);
  if (length < 1e-9 || weight === 0) return;
  const scale = MAX_SPEED / length;
  let fx = dirX * scale - vx;
  let fy = dirY * scale - vy;
  let fz = dirZ * scale - vz;
  const force = Math.sqrt(fx * fx + fy * fy + fz * fz);
  if (force > MAX_FORCE) {
    const clamp = MAX_FORCE / force;
    fx *= clamp;
    fy *= clamp;
    fz *= clamp;
  }
  steering.x += fx * weight;
  steering.y += fy * weight;
  steering.z += fz * weight;
}

/**
 * Turns the neighbour sums, the soft bound and the pointer into one
 * acceleration. Separation is a direct short-range force; the other two steer.
 */
export function applyForces(
  sums: NeighbourSums,
  params: FlockParams,
  px: number,
  py: number,
  pz: number,
  vx: number,
  vy: number,
  vz: number,
  predator: Predator | null,
): Steering {
  steering.x = 0;
  steering.y = 0;
  steering.z = 0;

  if (sums.count > 0) {
    if (params.separation !== 0) {
      const scale = params.separation * SEPARATION_GAIN;
      let sx = sums.separationX * scale;
      let sy = sums.separationY * scale;
      let sz = sums.separationZ * scale;
      const push = Math.sqrt(sx * sx + sy * sy + sz * sz);
      if (push > SEPARATION_MAX) {
        const cap = SEPARATION_MAX / push;
        sx *= cap;
        sy *= cap;
        sz *= cap;
      }
      steering.x += sx;
      steering.y += sy;
      steering.z += sz;
    }
    addSteer(sums.alignmentX, sums.alignmentY, sums.alignmentZ, vx, vy, vz, params.alignment);
    addSteer(
      sums.cohesionX / sums.count - px,
      sums.cohesionY / sums.count - py,
      sums.cohesionZ / sums.count - pz,
      vx,
      vy,
      vz,
      params.cohesion,
    );
  }

  const radius = Math.sqrt(px * px + py * py + pz * pz);
  if (radius > SOFT_LIMIT) {
    const over = Math.min(1, (radius - SOFT_LIMIT) / (WORLD_LIMIT - SOFT_LIMIT));
    const push = (BOUNDARY_FORCE * over) / radius;
    steering.x -= px * push;
    steering.y -= py * push;
    steering.z -= pz * push;
  }

  if (predator !== null) {
    const dx = px - predator.x;
    const dy = py - predator.y;
    const dz = pz - predator.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const away = params.pointerMode === 'predator';
    const reach = away ? PREDATOR_RADIUS : FOOD_RADIUS;
    if (distance > 1e-6 && distance < reach) {
      const falloff = 1 - distance / reach;
      const force = ((away ? PREDATOR_FORCE : FOOD_FORCE) * falloff) / distance;
      const sign = away ? 1 : -1;
      steering.x += dx * force * sign;
      steering.y += dy * force * sign;
      steering.z += dz * force * sign;
    }
  }

  return steering;
}
