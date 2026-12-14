import { describe, expect, it } from 'vitest';
import { makeRng } from '../../../engine/rng';
import { createGrid, rebuildGrid } from './grid';
import { createSums, gatherNeighbours } from './neighbours';
import { MAX_NEIGHBOURS, PERCEPTION, WORLD_LIMIT } from './tuning';

describe('neighbour gather', () => {
  it('caps the sample at MAX_NEIGHBOURS in a dense flock', () => {
    const count = 200;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const rng = makeRng(17);
    for (let index = 0; index < count; index += 1) {
      positions[index * 3] = (rng() * 2 - 1) * 2;
      positions[index * 3 + 1] = (rng() * 2 - 1) * 2;
      positions[index * 3 + 2] = (rng() * 2 - 1) * 2;
    }

    const grid = createGrid(count, PERCEPTION, WORLD_LIMIT);
    rebuildGrid(grid, positions, count);
    const sums = createSums();
    gatherNeighbours(
      grid,
      positions,
      velocities,
      0,
      positions[0]!,
      positions[1]!,
      positions[2]!,
      sums,
    );

    expect(sums.count).toBe(MAX_NEIGHBOURS);
  });
});
