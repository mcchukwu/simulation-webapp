import { createGrid, neighbourCandidates, rebuildGrid, type SpatialGrid } from './grid';

/** The flock stays inside this radius; the sphere edges push it back. */
export const WORLD_LIMIT = 20;
export const MIN_SPEED = 5;
export const MAX_SPEED = 10;

const SOFT_LIMIT = 14;
const BOUNDARY_FORCE = 60;
const MAX_FORCE = 30;
const PERCEPTION = 8;
const PERCEPTION_SQUARED = PERCEPTION * PERCEPTION;
/** Boids in a tight flock can all share a few buckets, so cap the work per agent. */
const MAX_NEIGHBOURS = 32;
const SEPARATION_RADIUS = 3.4;
const SEPARATION_SQUARED = SEPARATION_RADIUS * SEPARATION_RADIUS;
/** Short-range repulsion is a direct force, not a steering target, so it wins up close. */
const SEPARATION_GAIN = 12;
const SEPARATION_MAX = 240;
const PREDATOR_RADIUS = 14;
const PREDATOR_FORCE = 60;
const FOOD_RADIUS = 12;
const FOOD_FORCE = 30;
const START_RADIUS = 10;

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

export interface FlockState {
  count: number;
  positions: Float32Array;
  velocities: Float32Array;
  grid: SpatialGrid;
}

const steering = { x: 0, y: 0, z: 0 };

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
  const length = Math.hypot(dirX, dirY, dirZ);
  if (length < 1e-9 || weight === 0) return;
  const scale = MAX_SPEED / length;
  let fx = dirX * scale - vx;
  let fy = dirY * scale - vy;
  let fz = dirZ * scale - vz;
  const force = Math.hypot(fx, fy, fz);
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

/** Fills the state with a loose ball of agents, each already at flying speed. */
export function seedFlock(state: FlockState, rng: () => number): void {
  const { count, positions, velocities } = state;
  for (let index = 0; index < count; index += 1) {
    const radius = START_RADIUS * Math.cbrt(rng());
    const cosTheta = rng() * 2 - 1;
    const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
    const phi = rng() * Math.PI * 2;
    positions[index * 3] = radius * sinTheta * Math.cos(phi);
    positions[index * 3 + 1] = radius * sinTheta * Math.sin(phi);
    positions[index * 3 + 2] = radius * cosTheta;

    const speed = MIN_SPEED + rng() * (MAX_SPEED - MIN_SPEED);
    const vcos = rng() * 2 - 1;
    const vsin = Math.sqrt(1 - vcos * vcos);
    const vphi = rng() * Math.PI * 2;
    velocities[index * 3] = speed * vsin * Math.cos(vphi);
    velocities[index * 3 + 1] = speed * vsin * Math.sin(vphi);
    velocities[index * 3 + 2] = speed * vcos;
  }
}

export function createFlock(count: number, rng: () => number): FlockState {
  const state: FlockState = {
    count,
    positions: new Float32Array(count * 3),
    velocities: new Float32Array(count * 3),
    grid: createGrid(count, PERCEPTION, WORLD_LIMIT),
  };
  seedFlock(state, rng);
  return state;
}

/** One fixed step: separate, align, cohere, turn at the edge, flee or feed. */
export function stepFlock(
  state: FlockState,
  dt: number,
  params: FlockParams,
  predator: Predator | null,
  active: number = state.count,
): void {
  const { positions, velocities, grid } = state;
  const count = Math.min(state.count, Math.max(0, Math.floor(active)));
  rebuildGrid(grid, positions, count);

  let px = 0;
  let py = 0;
  let pz = 0;
  let vx = 0;
  let vy = 0;
  let vz = 0;
  let separationX = 0;
  let separationY = 0;
  let separationZ = 0;
  let alignmentX = 0;
  let alignmentY = 0;
  let alignmentZ = 0;
  let cohesionX = 0;
  let cohesionY = 0;
  let cohesionZ = 0;
  let neighbours = 0;

  const gather = (other: number): boolean => {
    const j = other * 3;
    const qx = positions[j]!;
    const qy = positions[j + 1]!;
    const qz = positions[j + 2]!;
    const dx = px - qx;
    const dy = py - qy;
    const dz = pz - qz;
    const squared = dx * dx + dy * dy + dz * dz;
    if (squared > PERCEPTION_SQUARED) return true;

    neighbours += 1;
    alignmentX += velocities[j]!;
    alignmentY += velocities[j + 1]!;
    alignmentZ += velocities[j + 2]!;
    cohesionX += qx;
    cohesionY += qy;
    cohesionZ += qz;
    if (squared < SEPARATION_SQUARED && squared > 1e-6) {
      const inverse = 1 / squared;
      separationX += dx * inverse;
      separationY += dy * inverse;
      separationZ += dz * inverse;
    }
    return neighbours < MAX_NEIGHBOURS;
  };

  for (let index = 0; index < count; index += 1) {
    const i = index * 3;
    px = positions[i]!;
    py = positions[i + 1]!;
    pz = positions[i + 2]!;
    vx = velocities[i]!;
    vy = velocities[i + 1]!;
    vz = velocities[i + 2]!;

    separationX = 0;
    separationY = 0;
    separationZ = 0;
    alignmentX = 0;
    alignmentY = 0;
    alignmentZ = 0;
    cohesionX = 0;
    cohesionY = 0;
    cohesionZ = 0;
    neighbours = 0;
    steering.x = 0;
    steering.y = 0;
    steering.z = 0;

    neighbourCandidates(grid, index, gather);

    if (neighbours > 0) {
      if (params.separation !== 0) {
        const scale = params.separation * SEPARATION_GAIN;
        let sx = separationX * scale;
        let sy = separationY * scale;
        let sz = separationZ * scale;
        const push = Math.hypot(sx, sy, sz);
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
      addSteer(alignmentX, alignmentY, alignmentZ, vx, vy, vz, params.alignment);
      addSteer(
        cohesionX / neighbours - px,
        cohesionY / neighbours - py,
        cohesionZ / neighbours - pz,
        vx,
        vy,
        vz,
        params.cohesion,
      );
    }

    const radius = Math.hypot(px, py, pz);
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
      const distance = Math.hypot(dx, dy, dz);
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

    vx += steering.x * dt;
    vy += steering.y * dt;
    vz += steering.z * dt;
    let speed = Math.hypot(vx, vy, vz);
    if (speed < 1e-6) {
      vx = MIN_SPEED;
      vy = 0;
      vz = 0;
      speed = MIN_SPEED;
    }
    const capped = Math.min(MAX_SPEED, Math.max(MIN_SPEED, speed));
    const speedScale = capped / speed;
    vx *= speedScale;
    vy *= speedScale;
    vz *= speedScale;

    px += vx * dt;
    py += vy * dt;
    pz += vz * dt;

    const outside = Math.hypot(px, py, pz);
    if (outside > WORLD_LIMIT) {
      const fit = WORLD_LIMIT / outside;
      px *= fit;
      py *= fit;
      pz *= fit;
      const nx = px / WORLD_LIMIT;
      const ny = py / WORLD_LIMIT;
      const nz = pz / WORLD_LIMIT;
      const outward = vx * nx + vy * ny + vz * nz;
      if (outward > 0) {
        vx -= nx * outward;
        vy -= ny * outward;
        vz -= nz * outward;
      }
      speed = Math.hypot(vx, vy, vz);
      if (speed > 1e-6) {
        const restore = Math.max(MIN_SPEED, speed) / speed;
        vx *= restore;
        vy *= restore;
        vz *= restore;
      }
    }

    positions[i] = px;
    positions[i + 1] = py;
    positions[i + 2] = pz;
    velocities[i] = vx;
    velocities[i + 1] = vy;
    velocities[i + 2] = vz;
  }
}

/** Average speed as 0 to 1, for the ambient sound. */
export function averageSpeed(state: FlockState, active: number = state.count): number {
  const count = Math.min(state.count, Math.max(0, Math.floor(active)));
  let total = 0;
  for (let index = 0; index < count; index += 1) {
    total += Math.hypot(
      state.velocities[index * 3]!,
      state.velocities[index * 3 + 1]!,
      state.velocities[index * 3 + 2]!,
    );
  }
  return count === 0 ? 0 : Math.min(1, total / count / MAX_SPEED);
}
