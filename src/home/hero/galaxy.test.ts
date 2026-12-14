import { describe, expect, it } from 'vitest';
import {
  GALAXY,
  makeGalaxy,
  makeHalo,
  omegaForRadius,
  armAngleForBranch,
  spiralAngleForRadius,
} from './galaxy';
import { makeHaze, makeKnots, makeOutskirts } from './galaxyFields';

function angularDistance(a: number, b: number): number {
  const turn = Math.PI * 2;
  const raw = (((a - b) % turn) + turn) % turn;
  return Math.min(raw, turn - raw);
}

function onArm(angle: number, radius: number, branch: number, offset: number, width: number) {
  const target = spiralAngleForRadius(radius) + armAngleForBranch(branch) + offset;
  return angularDistance(angle, target) <= width + 1e-6;
}

describe('makeGalaxy', () => {
  it('returns the requested number of stars', () => {
    const galaxy = makeGalaxy(1000, 7);
    expect(galaxy.count).toBe(1000);
    expect(galaxy.orbit).toHaveLength(4000);
    expect(galaxy.tint).toHaveLength(4000);
  });

  it('is deterministic for the same seed', () => {
    expect(makeGalaxy(200, 3)).toEqual(makeGalaxy(200, 3));
  });

  it('differs between seeds', () => {
    expect(makeGalaxy(200, 3).orbit).not.toEqual(makeGalaxy(200, 4).orbit);
  });

  it('keeps every star inside the disk', () => {
    const { orbit, tint } = makeGalaxy(5000, 9);
    for (let index = 0; index < 5000; index += 1) {
      const radius = orbit[index * 4]!;
      const height = orbit[index * 4 + 3]!;
      const size = tint[index * 4 + 1]!;
      expect(radius).toBeGreaterThanOrEqual(0);
      expect(radius).toBeLessThanOrEqual(GALAXY.outerRadius + 0.01);
      expect(Math.abs(height)).toBeLessThan(0.12);
      expect(size).toBeGreaterThan(0.5);
      expect(size).toBeLessThan(6);
    }
  });

  it('gives the bulge and the disk their decided shares of stars', () => {
    const galaxy = makeGalaxy(1000, 5);
    let bulge = 0;
    let disk = 0;
    for (let index = 0; index < galaxy.count; index += 1) {
      const branch = galaxy.tint[index * 4 + 3]!;
      if (branch < 0) bulge += 1;
      if (branch === 2) disk += 1;
    }
    expect(bulge).toBe(Math.floor(1000 * GALAXY.bulgeShare));
    expect(disk).toBe(Math.floor(1000 * GALAXY.diskShare));
  });

  it('places arm stars on one of two spiral arms', () => {
    const galaxy = makeGalaxy(4000, 11);
    for (let index = 0; index < galaxy.count; index += 1) {
      const branch = galaxy.tint[index * 4 + 3]!;
      if (branch !== 0 && branch !== 1) continue;
      const radius = galaxy.orbit[index * 4]!;
      const angle = galaxy.orbit[index * 4 + 1]!;
      if (!onArm(angle, radius, branch, 0, GALAXY.armWidth)) {
        const target = spiralAngleForRadius(radius) + armAngleForBranch(branch);
        throw new Error(
          `bad ${index} r=${radius} a=${angle} b=${branch} target=${target} d=${angularDistance(angle, target)}`,
        );
      }
    }
  });
});

describe('makeKnots', () => {
  it('keeps every knot on an arm, deterministic and bounded', () => {
    const knots = makeKnots(120, 31);
    expect(knots.count).toBe(120);
    expect(knots).toEqual(makeKnots(120, 31));

    for (let index = 0; index < knots.count; index += 1) {
      const radius = knots.orbit[index * 4]!;
      const angle = knots.orbit[index * 4 + 1]!;
      const branch = knots.tint[index * 4 + 3]!;
      const size = knots.tint[index * 4 + 1]!;
      expect(radius).toBeGreaterThanOrEqual(0.5);
      expect(radius).toBeLessThanOrEqual(GALAXY.outerRadius + 0.01);
      expect(onArm(angle, radius, branch, GALAXY.knotOffset, GALAXY.knotWidth)).toBe(true);
      expect(size).toBeGreaterThan(1);
      expect(size).toBeLessThan(6);
    }
  });
});

describe('makeHalo', () => {
  it('wraps the bulge in a spherical cloud of old stars', () => {
    const halo = makeHalo(400, 17);
    expect(halo).toEqual(makeHalo(400, 17));
    for (let index = 0; index < halo.count; index += 1) {
      const radius = halo.orbit[index * 4]!;
      const height = halo.orbit[index * 4 + 3]!;
      expect(radius).toBeGreaterThanOrEqual(0.05);
      expect(radius).toBeLessThanOrEqual(0.96);
      expect(Math.abs(height)).toBeLessThan(0.65);
      expect(halo.tint[index * 4 + 3]).toBe(-2);
    }
  });
});

describe('makeOutskirts', () => {
  it('scatters faint stars beyond the disk, deterministically', () => {
    const outskirts = makeOutskirts(300, 23);
    expect(outskirts).toEqual(makeOutskirts(300, 23));
    for (let index = 0; index < outskirts.count; index += 1) {
      const radius = outskirts.orbit[index * 4]!;
      expect(radius).toBeGreaterThanOrEqual(1.5);
      expect(radius).toBeLessThanOrEqual(3.01);
      expect(outskirts.tint[index * 4 + 3]).toBe(4);
    }
  });
});

describe('orbits', () => {
  it('spins inner stars faster than outer ones', () => {
    const galaxy = makeGalaxy(4000, 13);
    let inner = 0;
    let outer = 0;
    for (let index = 0; index < galaxy.count; index += 1) {
      const radius = galaxy.orbit[index * 4]!;
      const spin = galaxy.orbit[index * 4 + 2]!;
      if (radius < 0.5) inner = Math.max(inner, spin);
      if (radius > 1.8) outer = Math.max(outer, spin);
    }
    expect(inner).toBeGreaterThan(outer);
  });

  it('follows the flat rotation curve', () => {
    expect(omegaForRadius(0.3)).toBeGreaterThan(omegaForRadius(1.2));
    expect(omegaForRadius(1.2)).toBeGreaterThan(omegaForRadius(2));
  });
});

describe('makeHaze', () => {
  it('places the cloudy arm glow on the arms, deterministically', () => {
    const haze = makeHaze(400, 41);
    expect(haze).toEqual(makeHaze(400, 41));
    for (let index = 0; index < haze.count; index += 1) {
      const radius = haze.orbit[index * 4]!;
      const angle = haze.orbit[index * 4 + 1]!;
      const branch = haze.tint[index * 4 + 3]!;
      expect(onArm(angle, radius, branch, GALAXY.hazeOffset, GALAXY.hazeWidth)).toBe(true);
    }
  });
});
