import { cellCentre, type Tank } from './model';

export type BarrierKind = 'open' | 'double';

export interface BarrierSpec {
  kind: BarrierKind;
  /** World x of the wall. */
  x: number;
  /** World z of each gap centre. The two gaps are mirrored. */
  gapZ: number;
  gapWidth: number;
}

export interface WallSegment {
  zMin: number;
  zMax: number;
}

export const OPEN_WATER: BarrierSpec = { kind: 'open', x: -0.3, gapZ: 1.5, gapWidth: 1.4 };
export const DOUBLE_SLIT: BarrierSpec = { kind: 'double', x: -0.3, gapZ: 1.5, gapWidth: 1.4 };

/** The solid runs of the wall, which both the mask and the mesh use. */
export function wallSegments(spec: BarrierSpec, size: number): WallSegment[] {
  if (spec.kind !== 'double') return [];
  const half = size / 2;
  const gap = spec.gapWidth / 2;
  return [
    { zMin: -half, zMax: -spec.gapZ - gap },
    { zMin: -spec.gapZ + gap, zMax: spec.gapZ - gap },
    { zMin: spec.gapZ + gap, zMax: half },
  ].filter((segment) => segment.zMax > segment.zMin);
}

/** Marks one wall column, zeroes it, and leaves the gaps open. */
export function markBarrier(tank: Tank, spec: BarrierSpec): void {
  tank.barrier.fill(0);
  if (spec.kind !== 'double') return;

  const half = tank.size / 2;
  const column = Math.round((spec.x + half) / tank.dx - 0.5);
  if (column < 0 || column >= tank.n) return;

  const segments = wallSegments(spec, tank.size);
  for (let j = 0; j < tank.n; j += 1) {
    const z = cellCentre(tank, j);
    const solid = segments.some((segment) => z >= segment.zMin && z < segment.zMax);
    if (!solid) continue;
    const k = j * tank.n + column;
    tank.barrier[k] = 1;
    tank.current[k] = 0;
    tank.previous[k] = 0;
    tank.next[k] = 0;
  }
}
