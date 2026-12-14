import { describe, expect, it } from 'vitest';
import { clamp } from '../../../lib/math';
import { DOUBLE_SLIT, OPEN_WATER, markBarrier } from './barrier';
import { TANK_SIZE, createTank, stepTank, type Tank } from './model';
import { createSource, driveSource } from './source';

const SPEED = 1.5;
const WAVELENGTH = 1.3;
const SOURCE_X = -3.2;
const STEPS = 300;
const MEASURE_FROM_STEP = 228;

function cellIndex(tank: Tank, x: number, z: number): number {
  const half = tank.size / 2;
  const i = clamp(Math.round((x + half) / tank.dx - 0.5), 0, tank.n - 1);
  const j = clamp(Math.round((z + half) / tank.dx - 0.5), 0, tank.n - 1);
  return j * tank.n + i;
}

function sampleAt(tank: Tank, x: number, z: number): number {
  return tank.current[cellIndex(tank, x, z)]!;
}

/** Mean height squared in a square window, sampled at one point per cell. */
function regionEnergy(tank: Tank, xMin: number, xMax: number, zMin: number, zMax: number): number {
  let total = 0;
  let count = 0;
  for (let x = xMin; x <= xMax; x += tank.dx) {
    for (let z = zMin; z <= zMax; z += tank.dx) {
      const height = sampleAt(tank, x, z);
      total += height * height;
      count += 1;
    }
  }
  return count === 0 ? 0 : total / count;
}

interface DownstreamEnergy {
  firstGap: number;
  secondGap: number;
  wall: number;
}

function measureDownstream(): DownstreamEnergy {
  const tank = createTank({ n: 160, size: TANK_SIZE, damping: 0.02 });
  markBarrier(tank, DOUBLE_SLIT);
  const source = createSource(tank, SOURCE_X, 0, 0.5, SPEED / WAVELENGTH);

  const energy = { firstGap: 0, secondGap: 0, wall: 0 };
  let samples = 0;

  for (let step = 0; step < STEPS; step += 1) {
    driveSource(tank, source, step / 60);
    stepTank(tank, 1 / 60, SPEED);
    if (step < MEASURE_FROM_STEP) continue;

    energy.firstGap += regionEnergy(tank, 0.5, 1.1, 0.9, 2.1);
    energy.secondGap += regionEnergy(tank, 0.5, 1.1, -2.1, -0.9);
    energy.wall += regionEnergy(tank, 0.5, 1.1, 4.2, 5.2);
    samples += 1;
  }

  return {
    firstGap: energy.firstGap / samples,
    secondGap: energy.secondGap / samples,
    wall: energy.wall / samples,
  };
}

describe('barrier', () => {
  it('marks one wall column and leaves both gaps open', () => {
    const tank = createTank({ n: 120, size: TANK_SIZE });
    markBarrier(tank, DOUBLE_SLIT);

    expect(tank.barrier[cellIndex(tank, DOUBLE_SLIT.x, 3.5)]).toBe(1);
    expect(tank.barrier[cellIndex(tank, DOUBLE_SLIT.x, 0)]).toBe(1);
    expect(tank.barrier[cellIndex(tank, DOUBLE_SLIT.x, DOUBLE_SLIT.gapZ)]).toBe(0);
    expect(tank.barrier[cellIndex(tank, DOUBLE_SLIT.x, -DOUBLE_SLIT.gapZ)]).toBe(0);
  });

  it('marks nothing in open water', () => {
    const tank = createTank({ n: 99, size: TANK_SIZE });
    markBarrier(tank, DOUBLE_SLIT);
    markBarrier(tank, OPEN_WATER);

    expect(tank.barrier.some((cell) => cell === 1)).toBe(false);
  });

  it('puts wave energy behind the gaps, not behind the wall', () => {
    const energy = measureDownstream();

    expect(energy.firstGap).toBeGreaterThan(energy.wall * 8);
    expect(energy.secondGap).toBeGreaterThan(energy.wall * 8);
    expect(energy.firstGap).toBeGreaterThan(1e-5);

    const ratio = energy.firstGap / energy.secondGap;
    expect(ratio).toBeGreaterThan(0.75);
    expect(ratio).toBeLessThan(1.33);
  });
});
