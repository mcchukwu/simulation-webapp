/** A uniform 3D grid over a cube, rebuilt each step with a counting sort. */
export interface SpatialGrid {
  readonly cellSize: number;
  /** Buckets per axis; the cube spans -limit to +limit. */
  readonly axis: number;
  readonly cells: number;
  readonly limit: number;
  /** Bucket c owns entries starts[c] up to starts[c + 1]. */
  readonly starts: Int32Array;
  readonly entries: Int32Array;
  readonly cellOf: Int32Array;
  readonly cursor: Int32Array;
}

export function createGrid(capacity: number, cellSize: number, limit: number): SpatialGrid {
  const axis = Math.max(1, Math.ceil((limit * 2) / cellSize));
  const cells = axis * axis * axis;
  return {
    cellSize,
    axis,
    cells,
    limit,
    starts: new Int32Array(cells + 1),
    entries: new Int32Array(capacity),
    cellOf: new Int32Array(capacity),
    cursor: new Int32Array(cells),
  };
}

export function cellIndex(grid: SpatialGrid, x: number, y: number, z: number): number {
  const { cellSize, axis, limit } = grid;
  const ix = Math.min(axis - 1, Math.max(0, Math.floor((x + limit) / cellSize)));
  const iy = Math.min(axis - 1, Math.max(0, Math.floor((y + limit) / cellSize)));
  const iz = Math.min(axis - 1, Math.max(0, Math.floor((z + limit) / cellSize)));
  return ix + axis * (iy + axis * iz);
}

/** Counts each point into its bucket, then writes the bucket ranges and entries. */
export function rebuildGrid(grid: SpatialGrid, positions: Float32Array, count: number): void {
  const { starts, entries, cellOf, cells, cursor } = grid;
  starts.fill(0);

  for (let index = 0; index < count; index += 1) {
    const cell = cellIndex(
      grid,
      positions[index * 3]!,
      positions[index * 3 + 1]!,
      positions[index * 3 + 2]!,
    );
    cellOf[index] = cell;
    starts[cell + 1]! += 1;
  }
  for (let cell = 0; cell < cells; cell += 1) {
    starts[cell + 1]! += starts[cell]!;
  }

  for (let cell = 0; cell < cells; cell += 1) {
    cursor[cell] = starts[cell]!;
  }
  for (let index = 0; index < count; index += 1) {
    entries[cursor[cellOf[index]!]!] = index;
    cursor[cellOf[index]!]! += 1;
  }
}

/**
 * Calls visit for every point in the 27 buckets around the point's own bucket.
 * A visit that returns false stops the scan, so a dense flock can cap its work.
 */
export function neighbourCandidates(
  grid: SpatialGrid,
  index: number,
  visit: (other: number) => boolean | void,
): void {
  const { axis, starts, entries, cellOf } = grid;
  const cell = cellOf[index]!;
  const ix = cell % axis;
  const iy = Math.floor(cell / axis) % axis;
  const iz = Math.floor(cell / (axis * axis));
  const fromX = Math.max(0, ix - 1);
  const toX = Math.min(axis - 1, ix + 1);
  const fromY = Math.max(0, iy - 1);
  const toY = Math.min(axis - 1, iy + 1);
  const fromZ = Math.max(0, iz - 1);
  const toZ = Math.min(axis - 1, iz + 1);

  for (let z = fromZ; z <= toZ; z += 1) {
    for (let y = fromY; y <= toY; y += 1) {
      for (let x = fromX; x <= toX; x += 1) {
        const bucket = x + axis * (y + axis * z);
        for (let slot = starts[bucket]!; slot < starts[bucket + 1]!; slot += 1) {
          const other = entries[slot]!;
          if (other !== index && visit(other) === false) return;
        }
      }
    }
  }
}
