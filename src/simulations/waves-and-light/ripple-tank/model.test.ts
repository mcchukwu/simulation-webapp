import { describe, expect, it } from 'vitest';
import { QUALITY_TIERS } from '../../../engine/quality';
import { clamp } from '../../../lib/math';
import { gridSizeFor } from './grid';
import { definition } from './meta';
import {
  CFL_LIMIT,
  TANK_SIZE,
  courant,
  createTank,
  meanSquare,
  resampleTank,
  stepTank,
  type Tank,
} from './model';
import { dropAt } from './source';

function rangeControl(id: string) {
  const control = definition.controls.find((candidate) => candidate.id === id);
  if (control?.kind !== 'range') throw new Error(`range control ${id} is missing`);
  return control;
}

const speedControl = rangeControl('speed');
const wavelengthControl = rangeControl('wavelength');
const coarsestTier = QUALITY_TIERS[QUALITY_TIERS.length - 1]!;
const coarsestGrid = gridSizeFor(coarsestTier);

function cellIndex(tank: Tank, x: number, z: number): number {
  const half = tank.size / 2;
  const i = clamp(Math.round((x + half) / tank.dx - 0.5), 0, tank.n - 1);
  const j = clamp(Math.round((z + half) / tank.dx - 0.5), 0, tank.n - 1);
  return j * tank.n + i;
}

function sampleAt(tank: Tank, x: number, z: number): number {
  return tank.current[cellIndex(tank, x, z)]!;
}

function peakHeight(tank: Tank): number {
  let peak = 0;
  for (const height of tank.current) peak = Math.max(peak, Math.abs(height));
  return peak;
}

/** Radius of the largest absolute height on the +x side of the centre row. */
function ringRadius(tank: Tank): number {
  const row = Math.floor(tank.n / 2);
  const half = tank.size / 2;
  let best = Math.floor(tank.n / 2) + 2;
  let bestHeight = 0;
  for (let i = best; i < tank.n - 2; i += 1) {
    const height = Math.abs(tank.current[row * tank.n + i]!);
    if (height > bestHeight) {
      bestHeight = height;
      best = i;
    }
  }
  return -half + (best + 0.5) * tank.dx;
}

/** The crest nearest a world x, by parabolic interpolation over the centre row. */
function crestNear(tank: Tank, expectedX: number, wavelength: number): number {
  const row = Math.floor(tank.n / 2);
  const half = tank.size / 2;
  const search = wavelength / 4;
  const from = Math.max(1, Math.ceil((expectedX - search + half) / tank.dx - 0.5));
  const to = Math.min(tank.n - 2, Math.floor((expectedX + search + half) / tank.dx - 0.5));
  let best = from;
  let bestHeight = -Infinity;
  for (let i = from; i <= to; i += 1) {
    const height = tank.current[row * tank.n + i]!;
    if (height > bestHeight) {
      bestHeight = height;
      best = i;
    }
  }
  const left = tank.current[row * tank.n + best - 1]!;
  const right = tank.current[row * tank.n + best + 1]!;
  const denominator = left - 2 * bestHeight + right;
  const offset = denominator === 0 ? 0 : (0.5 * (left - right)) / denominator;
  return -half + (best + 0.5 + offset) * tank.dx;
}

/** A right-moving plane wave with the scheme's own one-step history. */
function fillPlaneWave(tank: Tank, wavelength: number, speed: number, dt: number): void {
  const waveNumber = (2 * Math.PI) / wavelength;
  const half = tank.size / 2;
  for (let j = 0; j < tank.n; j += 1) {
    for (let i = 0; i < tank.n; i += 1) {
      const x = -half + (i + 0.5) * tank.dx;
      const k = j * tank.n + i;
      tank.current[k] = Math.sin(waveNumber * x);
      tank.previous[k] = Math.sin(waveNumber * (x + speed * dt));
    }
  }
}

/** A right-moving Gaussian packet centred on (x, z), with no left-going half. */
function fillPulse(
  tank: Tank,
  x: number,
  z: number,
  radius: number,
  speed: number,
  dt: number,
): void {
  const half = tank.size / 2;
  for (let j = 0; j < tank.n; j += 1) {
    for (let i = 0; i < tank.n; i += 1) {
      const px = -half + (i + 0.5) * tank.dx;
      const pz = -half + (j + 0.5) * tank.dx;
      const k = j * tank.n + i;
      tank.current[k] = Math.exp(-((px - x) ** 2 + (pz - z) ** 2) / (2 * radius * radius));
      tank.previous[k] = Math.exp(
        -((px - x + speed * dt) ** 2 + (pz - z) ** 2) / (2 * radius * radius),
      );
    }
  }
}

describe('heightfield water', () => {
  it.each([
    { n: 161, speed: 1.2, wavelength: 2 },
    { n: 161, speed: 2, wavelength: 2 },
    { n: coarsestGrid, speed: speedControl.max, wavelength: wavelengthControl.min },
    { n: coarsestGrid, speed: speedControl.default, wavelength: wavelengthControl.min },
  ])(
    'moves a plane wave on n=$n at $speed units per second with wavelength $wavelength',
    ({ n, speed, wavelength }) => {
      const dt = 1 / 60;
      const tank = createTank({ n, size: TANK_SIZE, damping: 0 });
      fillPlaneWave(tank, wavelength, speed, dt);

      const start = wavelength / 4;
      for (let step = 0; step < 60; step += 1) {
        stepTank(tank, dt, speed);
      }

      const travelled = crestNear(tank, start + speed, wavelength) - start;
      expect(travelled).toBeGreaterThan(speed * 0.97);
      expect(travelled).toBeLessThan(speed * 1.03);
    },
  );

  it('clamps the Courant number to the 2D stability limit', () => {
    const tank = createTank({ n: 64, size: TANK_SIZE });
    expect(courant(100, 1 / 60, tank.dx)).toBeCloseTo(CFL_LIMIT, 12);
    expect(courant(1.5, 1 / 60, tank.dx)).toBeCloseTo(1.5 / 60 / tank.dx, 12);
  });

  it('stays bounded for 1,200 steps even when the requested speed breaks the limit', () => {
    const tank = createTank({ n: 65, size: TANK_SIZE, damping: 0 });
    fillPlaneWave(tank, 2, 0, 1 / 60);

    for (let step = 0; step < 1200; step += 1) {
      stepTank(tank, 1 / 60, 100);
    }

    const peak = peakHeight(tank);
    expect(Number.isFinite(peak)).toBe(true);
    expect(peak).toBeLessThan(3);
  });

  it('lets an outgoing pulse leave through the open rim', () => {
    const tank = createTank({ n: 129, size: TANK_SIZE, damping: 0 });
    fillPulse(tank, 0, 0, 0.3, 1.5, 1 / 60);
    const initial = peakHeight(tank);

    for (let step = 0; step < 360; step += 1) {
      stepTank(tank, 1 / 60, 1.5);
    }

    expect(peakHeight(tank)).toBeLessThan(initial * 0.1);
  });

  it('keeps a drop ring when the grid changes', () => {
    const fine = createTank({ n: 161, size: TANK_SIZE, damping: 0 });
    dropAt(fine, 0, 0, -0.6, 0.35);
    for (let step = 0; step < 36; step += 1) {
      stepTank(fine, 1 / 60, 1.5);
    }
    const finePeak = peakHeight(fine);
    const fineRadius = ringRadius(fine);

    const coarse = createTank({ n: 73, size: TANK_SIZE, damping: 0 });
    resampleTank(fine, coarse);

    expect(peakHeight(coarse)).toBeGreaterThan(finePeak * 0.75);
    expect(peakHeight(coarse)).toBeLessThan(finePeak * 1.25);
    expect(Math.abs(ringRadius(coarse) - fineRadius)).toBeLessThan(0.3);
    expect(meanSquare(coarse)).toBeGreaterThan(meanSquare(fine) * 0.65);
    expect(sampleAt(coarse, 0, 0)).not.toBe(0);
  });

  it('decays a still field under damping', () => {
    const tank = createTank({ n: 96, size: TANK_SIZE, damping: 0.6 });
    dropAt(tank, 0, 0, 1, 0.3);
    const initial = peakHeight(tank);

    for (let step = 0; step < 240; step += 1) {
      stepTank(tank, 1 / 60, 1.5);
    }

    expect(peakHeight(tank)).toBeLessThan(initial * 0.5);
  });
});
