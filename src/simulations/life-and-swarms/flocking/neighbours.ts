import { neighbourCandidates, type SpatialGrid } from './grid';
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

const query: {
  positions: Float32Array<ArrayBufferLike>;
  velocities: Float32Array<ArrayBufferLike>;
  px: number;
  py: number;
  pz: number;
  sums: NeighbourSums;
} = {
  positions: new Float32Array(0),
  velocities: new Float32Array(0),
  px: 0,
  py: 0,
  pz: 0,
  sums: createSums(),
};

function visit(other: number): boolean {
  const positions = query.positions;
  const j = other * 3;
  const qx = positions[j]!;
  const qy = positions[j + 1]!;
  const qz = positions[j + 2]!;
  const dx = query.px - qx;
  const dy = query.py - qy;
  const dz = query.pz - qz;
  const squared = dx * dx + dy * dy + dz * dz;
  if (squared > PERCEPTION_SQUARED) return true;

  const sums = query.sums;
  sums.count += 1;
  const velocities = query.velocities;
  sums.alignmentX += velocities[j]!;
  sums.alignmentY += velocities[j + 1]!;
  sums.alignmentZ += velocities[j + 2]!;
  sums.cohesionX += qx;
  sums.cohesionY += qy;
  sums.cohesionZ += qz;
  if (squared < SEPARATION_SQUARED && squared > 1e-6) {
    const inverse = 1 / squared;
    sums.separationX += dx * inverse;
    sums.separationY += dy * inverse;
    sums.separationZ += dz * inverse;
  }
  return sums.count < MAX_NEIGHBOURS;
}

/**
 * Collects the neighbours of one boid into a reused sums object. The scan is
 * capped at MAX_NEIGHBOURS because a tight flock shares a few grid buckets.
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
  query.positions = positions;
  query.velocities = velocities;
  query.px = px;
  query.py = py;
  query.pz = pz;
  query.sums = sums;
  neighbourCandidates(grid, index, visit);
}
