import { createGrid, rebuildGrid, type SpatialGrid } from './grid';
import { applyForces, type FlockParams, type Predator } from './forces';
import { createSums, gatherNeighbours, resetSums } from './neighbours';
import { seedFlock } from './seed';
import { MAX_SPEED, MIN_SPEED, PERCEPTION, WORLD_LIMIT } from './tuning';

export { fillFromFlock, seedFlock } from './seed';
export { MAX_SPEED, MIN_SPEED, WORLD_LIMIT } from './tuning';
export type { FlockParams, PointerMode, Predator } from './forces';

export interface FlockState {
  count: number;
  positions: Float32Array;
  velocities: Float32Array;
  grid: SpatialGrid;
}

const sums = createSums();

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

/** One fixed step: gather neighbours, turn their pull into forces, then move. */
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

  for (let index = 0; index < count; index += 1) {
    const i = index * 3;
    let px = positions[i]!;
    let py = positions[i + 1]!;
    let pz = positions[i + 2]!;
    let vx = velocities[i]!;
    let vy = velocities[i + 1]!;
    let vz = velocities[i + 2]!;

    resetSums(sums);
    gatherNeighbours(grid, positions, velocities, index, px, py, pz, sums);
    const force = applyForces(sums, params, px, py, pz, vx, vy, vz, predator);

    vx += force.x * dt;
    vy += force.y * dt;
    vz += force.z * dt;
    let speed = Math.sqrt(vx * vx + vy * vy + vz * vz);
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

    const outside = Math.sqrt(px * px + py * py + pz * pz);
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
      speed = Math.sqrt(vx * vx + vy * vy + vz * vz);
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
    const vx = state.velocities[index * 3]!;
    const vy = state.velocities[index * 3 + 1]!;
    const vz = state.velocities[index * 3 + 2]!;
    total += Math.sqrt(vx * vx + vy * vy + vz * vz);
  }
  return count === 0 ? 0 : Math.min(1, total / count / MAX_SPEED);
}
