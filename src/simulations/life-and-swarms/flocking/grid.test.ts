import { describe, expect, it } from 'vitest';
import { makeRng } from '../../../engine/rng';
import { createGrid, neighbourCandidates, rebuildGrid } from './grid';

const CELL = 8;
const LIMIT = 30;

function randomPositions(count: number, seed: number): Float32Array {
  const rng = makeRng(seed);
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    positions[index * 3] = (rng() * 2 - 1) * LIMIT;
    positions[index * 3 + 1] = (rng() * 2 - 1) * LIMIT;
    positions[index * 3 + 2] = (rng() * 2 - 1) * LIMIT;
  }
  return positions;
}

function collected(grid: ReturnType<typeof createGrid>, index: number): number[] {
  const found: number[] = [];
  neighbourCandidates(grid, index, (other) => {
    found.push(other);
  });
  return found;
}

describe('spatial grid', () => {
  it('finds every point closer than one cell', () => {
    const count = 120;
    const positions = randomPositions(count, 7);
    const grid = createGrid(count, CELL, LIMIT);
    rebuildGrid(grid, positions, count);

    for (let index = 0; index < count; index += 1) {
      const found = new Set(collected(grid, index));
      for (let other = 0; other < count; other += 1) {
        if (other === index) continue;
        const dx = positions[index * 3]! - positions[other * 3]!;
        const dy = positions[index * 3 + 1]! - positions[other * 3 + 1]!;
        const dz = positions[index * 3 + 2]! - positions[other * 3 + 2]!;
        if (Math.hypot(dx, dy, dz) < CELL / 2) {
          expect(found.has(other)).toBe(true);
        }
      }
    }
  });

  it('scans only the neighbourhood, not the whole world', () => {
    const positions = new Float32Array(9);
    positions[3] = 25;
    positions[6] = -25;
    const grid = createGrid(3, CELL, LIMIT);
    rebuildGrid(grid, positions, 3);

    const found = collected(grid, 0);
    expect(found).not.toContain(1);
    expect(found).not.toContain(2);
  });

  it('visits every other point once when they share a cell', () => {
    const count = 25;
    const positions = new Float32Array(count * 3);
    const grid = createGrid(count, CELL, LIMIT);
    rebuildGrid(grid, positions, count);

    const found = collected(grid, 0);
    expect(found).toHaveLength(count - 1);
    expect(new Set(found).size).toBe(count - 1);
    expect(found).not.toContain(0);
  });

  it('stops the scan when a visit returns false', () => {
    const count = 20;
    const positions = new Float32Array(count * 3);
    const grid = createGrid(count, CELL, LIMIT);
    rebuildGrid(grid, positions, count);

    let visits = 0;
    neighbourCandidates(grid, 0, () => {
      visits += 1;
      return visits < 5;
    });
    expect(visits).toBe(5);
  });

  it('keeps every point in exactly one cell bucket', () => {
    const count = 200;
    const positions = randomPositions(count, 11);
    const grid = createGrid(count, CELL, LIMIT);
    rebuildGrid(grid, positions, count);

    const buckets = new Set<number>();
    for (let index = 0; index < count; index += 1) {
      buckets.add(grid.cellOf[index]!);
    }
    let total = 0;
    for (let cell = 0; cell < grid.cells; cell += 1) {
      total += grid.starts[cell + 1]! - grid.starts[cell]!;
    }
    expect(total).toBe(count);
    expect(buckets.size).toBeGreaterThan(1);
  });
});
