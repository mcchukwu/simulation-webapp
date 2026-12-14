import type { Tank } from './model';

const SOURCE_SIGMA = 0.2;
/** Volume injected per step at the source centre, before the Gaussian falloff. */
const SOURCE_GAIN = 0.04;

export interface RippleSource {
  x: number;
  z: number;
  amplitude: number;
  frequency: number;
  cells: Int32Array;
  weights: Float32Array;
}

function clampIndex(value: number, n: number): number {
  return Math.min(Math.max(value, 0), n - 1);
}

/** Adds a Gaussian depression to the current height, as a drop would. */
export function dropAt(tank: Tank, x: number, z: number, amplitude = 0.5, radius = 0.22): void {
  const half = tank.size / 2;
  const reach = radius * 3;
  const iMin = clampIndex(Math.floor((x - reach + half) / tank.dx - 0.5), tank.n);
  const iMax = clampIndex(Math.ceil((x + reach + half) / tank.dx - 0.5), tank.n);
  const jMin = clampIndex(Math.floor((z - reach + half) / tank.dx - 0.5), tank.n);
  const jMax = clampIndex(Math.ceil((z + reach + half) / tank.dx - 0.5), tank.n);
  const sigma2 = radius * radius;

  for (let j = jMin; j <= jMax; j += 1) {
    const dz = -half + (j + 0.5) * tank.dx - z;
    for (let i = iMin; i <= iMax; i += 1) {
      const dx = -half + (i + 0.5) * tank.dx - x;
      const k = j * tank.n + i;
      if (tank.barrier[k] === 1) continue;
      tank.current[k]! += amplitude * Math.exp(-(dx * dx + dz * dz) / (2 * sigma2));
    }
  }
}

/** A source that pre-computes which cells it drives, so a step allocates nothing. */
export function createSource(
  tank: Tank,
  x: number,
  z: number,
  amplitude: number,
  frequency: number,
): RippleSource {
  const half = tank.size / 2;
  const reach = SOURCE_SIGMA * 3;
  const cells: number[] = [];
  const weights: number[] = [];
  const sigma2 = SOURCE_SIGMA * SOURCE_SIGMA;

  for (let j = 0; j < tank.n; j += 1) {
    const dz = -half + (j + 0.5) * tank.dx - z;
    for (let i = 0; i < tank.n; i += 1) {
      const dx = -half + (i + 0.5) * tank.dx - x;
      const squared = dx * dx + dz * dz;
      if (squared > reach * reach) continue;
      const k = j * tank.n + i;
      if (tank.barrier[k] === 1) continue;
      cells.push(k);
      weights.push(Math.exp(-squared / (2 * sigma2)));
    }
  }

  return {
    x,
    z,
    amplitude,
    frequency,
    cells: Int32Array.from(cells),
    weights: Float32Array.from(weights),
  };
}

/**
 * Adds the driven height to the source disc's history, which acts as a force
 * in the next step. The field itself is never pinned, so the outgoing wave
 * leaves through the source rim instead of being absorbed by it.
 */
export function driveSource(tank: Tank, source: RippleSource, time: number): void {
  const injection =
    source.amplitude * Math.sin(2 * Math.PI * source.frequency * time) * SOURCE_GAIN;
  for (let index = 0; index < source.cells.length; index += 1) {
    const k = source.cells[index]!;
    tank.previous[k] = tank.previous[k]! - injection * source.weights[index]!;
  }
}
