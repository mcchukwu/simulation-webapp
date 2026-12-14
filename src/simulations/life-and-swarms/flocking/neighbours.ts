import type { SpatialGrid } from './grid';
import { MAX_NEIGHBOURS, PERCEPTION_SQUARED, SEPARATION_SQUARED } from './tuning';

/** The sums one boid collects from its neighbours in a step. */
export interface NeighbourSums {
  separationX: number;
  separationY: number;
  separationZ: number;
  alignmentX: number;
  alignmentY: number;
  alignmentZ: number;
  cohesionX: number;
  cohesionY: number;
  cohesionZ: number;
  count: number;
}

export function createSums(): NeighbourSums {
  return {
    separationX: 0,
    separationY: 0,
    separationZ: 0,
    alignmentX: 0,
    alignmentY: 0,
    alignmentZ: 0,
    cohesionX: 0,
    cohesionY: 0,
    cohesionZ: 0,
    count: 0,
  };
}

export function resetSums(sums: NeighbourSums): void {
  sums.separationX = 0;
  sums.separationY = 0;
  sums.separationZ = 0;
  sums.alignmentX = 0;
  sums.alignmentY = 0;
  sums.alignmentZ = 0;
  sums.cohesionX = 0;
  sums.cohesionY = 0;
  sums.cohesionZ = 0;
  sums.count = 0;
}

const NEIGHBOUR_CELLS: ReadonlyArray<readonly [number, number, number]> = (() => {
  const cells: Array<[number, number, number, number]> = [];
  for (let dz = -1; dz <= 1; dz += 1) {
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        cells.push([dx, dy, dz, dx * dx + dy * dy + dz * dz]);
      }
    }
  }
  cells.sort((a, b) => a[3] - b[3]);
  return cells.map(([dx, dy, dz]) => [dx, dy, dz] as const);
})();

/**
 * Collects the neighbours of one boid into a reused sums object. The scan is
 * capped at MAX_NEIGHBOURS because a tight flock shares a few grid buckets.
 * The bucket walk is inlined and starts with the point's own cell, so a dense
 * flock finds its local neighbours without scanning every far cell around it.
 */
export function gatherNeighbours(
  grid: SpatialGrid,
  positions: Float32Array,
  velocities: Float32Array,
  index: number,
  px: number,
  py: number,
  pz: number,
  sums: NeighbourSums,
): void {
  let separationX = sums.separationX;
  let separationY = sums.separationY;
  let separationZ = sums.separationZ;
  let alignmentX = sums.alignmentX;
  let alignmentY = sums.alignmentY;
  let alignmentZ = sums.alignmentZ;
  let cohesionX = sums.cohesionX;
  let cohesionY = sums.cohesionY;
  let cohesionZ = sums.cohesionZ;
  let count = sums.count;

  const { axis, starts, entries, cellOf } = grid;
  const cell = cellOf[index]!;
  const ix = cell % axis;
  const iy = Math.floor(cell / axis) % axis;
  const iz = Math.floor(cell / (axis * axis));

  outer: for (let offset = 0; offset < NEIGHBOUR_CELLS.length; offset += 1) {
    const [dx, dy, dz] = NEIGHBOUR_CELLS[offset]!;
    const x = ix + dx;
    const y = iy + dy;
    const z = iz + dz;
    if (x < 0 || y < 0 || z < 0 || x >= axis || y >= axis || z >= axis) continue;
    const bucket = x + axis * (y + axis * z);
    for (let slot = starts[bucket]!; slot < starts[bucket + 1]!; slot += 1) {
      const other = entries[slot]!;
      if (other === index) continue;
      const j = other * 3;
      const qx = positions[j]!;
      const qy = positions[j + 1]!;
      const qz = positions[j + 2]!;
      const rx = px - qx;
      const ry = py - qy;
      const rz = pz - qz;
      const squared = rx * rx + ry * ry + rz * rz;
      if (squared > PERCEPTION_SQUARED) continue;

      count += 1;
      alignmentX += velocities[j]!;
      alignmentY += velocities[j + 1]!;
      alignmentZ += velocities[j + 2]!;
      cohesionX += qx;
      cohesionY += qy;
      cohesionZ += qz;
      if (squared < SEPARATION_SQUARED && squared > 1e-6) {
        const inverse = 1 / squared;
        separationX += rx * inverse;
        separationY += ry * inverse;
        separationZ += rz * inverse;
      }
      if (count >= MAX_NEIGHBOURS) break outer;
    }
  }

  sums.separationX = separationX;
  sums.separationY = separationY;
  sums.separationZ = separationZ;
  sums.alignmentX = alignmentX;
  sums.alignmentY = alignmentY;
  sums.alignmentZ = alignmentZ;
  sums.cohesionX = cohesionX;
  sums.cohesionY = cohesionY;
  sums.cohesionZ = cohesionZ;
  sums.count = count;
}
