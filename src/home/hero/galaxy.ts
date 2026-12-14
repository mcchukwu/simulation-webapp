import { makeRng } from '../../engine/rng';

/** A point population: orbit r/an/omega/h, tint seed/size/phase/branch. */
export interface GalaxyData {
  count: number;
  /** radius, base angle, angular speed, height above the disk. */
  orbit: Float32Array;
  /** colour seed, point size, twinkle phase, branch (-1 for the bulge). */
  tint: Float32Array;
}

export const GALAXY = {
  bulgeShare: 0.25,
  diskShare: 0.3,
  bulgeRadius: 0.55,
  innerRadius: 0.02,
  spiralStart: 0.35,
  outerRadius: 2.05,
  twist: 2.4,
  armWidth: 0.36,
  dustOffset: -0.14,
  dustWidth: 0.09,
  knotOffset: 0.04,
  knotWidth: 0.12,
  hazeOffset: 0.02,
  hazeWidth: 0.26,
  tilt: 0.86,
  yaw: 0.38,
  positionAngle: -0.55,
  centreY: 0.46,
  depth: -0.35,
} as const;

const TURN = Math.PI * 2;

/** The arms are not exactly opposite; a small gap breaks the perfect oval. */
export function armAngleForBranch(branch: number): number {
  return branch === 0 ? 0 : Math.PI + 0.22;
}

/**
 * Angular speed of an orbit at a radius. The flat rotation curve of a real
 * disk galaxy: inner stars lap the outer ones, so the arms shear very slowly.
 */
export function omegaForRadius(radius: number): number {
  return 0.11 / (0.8 + radius);
}

/** The log-spiral angle of the first arm at a given radius. */
export function spiralAngleForRadius(radius: number): number {
  return GALAXY.twist * Math.log(1 + Math.max(radius - 0.2, 0) * 2.2);
}

function gauss(rng: () => number): number {
  return (rng() + rng() + rng() - 1.5) / 1.5;
}

/**
 * The old bulge, a smooth disk, and two log-spiral arms on top of it. Arm
 * stars gather into clumps around a few cluster centres, the way young stars
 * form in real galaxies, and a few supergiants stand out among them.
 */
export function makeGalaxy(count: number, seed: number): GalaxyData {
  const rng = makeRng(seed);
  const orbit = new Float32Array(count * 4);
  const tint = new Float32Array(count * 4);
  const bulgeCount = Math.floor(count * GALAXY.bulgeShare);
  const diskCount = bulgeCount + Math.floor(count * GALAXY.diskShare);

  const clusterCount = Math.max(16, Math.round(count / 2600));
  const clusters: { radius: number; branch: number; offset: number }[] = [];
  for (let index = 0; index < clusterCount; index += 1) {
    clusters.push({
      radius: 0.5 + Math.pow(rng(), 0.85) * (GALAXY.outerRadius - 0.5),
      branch: index % 2,
      offset: (rng() * 2 - 1) * 0.06,
    });
  }

  for (let index = 0; index < count; index += 1) {
    const bulge = index < bulgeCount;
    const disk = !bulge && index < diskCount;
    let branch = bulge ? -1 : disk ? 2 : rng() < 0.55 ? 0 : 1;
    let radius: number;
    let angle: number;
    let height: number;

    if (bulge) {
      radius =
        GALAXY.innerRadius + Math.pow(rng(), 1.7) * (GALAXY.bulgeRadius - GALAXY.innerRadius);
      angle = rng() * TURN;
      height = gauss(rng) * 0.08;
    } else if (disk) {
      radius = 0.18 + Math.pow(rng(), 0.7) * (GALAXY.outerRadius - 0.18);
      angle = rng() * TURN;
      height = gauss(rng) * (0.025 + radius * 0.02);
    } else if (rng() < 0.3) {
      const cluster = clusters[Math.floor(rng() * clusters.length)]!;
      branch = cluster.branch;
      radius = Math.min(
        GALAXY.outerRadius,
        Math.max(GALAXY.spiralStart, cluster.radius + gauss(rng) * 0.07),
      );
      angle =
        spiralAngleForRadius(radius) +
        armAngleForBranch(cluster.branch) +
        cluster.offset +
        gauss(rng) * 0.06;
      height = gauss(rng) * (0.03 + radius * 0.02);
    } else {
      const armOuter = branch === 0 ? GALAXY.outerRadius : 1.7;
      const spread = Math.pow(rng(), 0.8);
      radius = GALAXY.spiralStart + spread * (armOuter - GALAXY.spiralStart);
      const width = GALAXY.armWidth * (1 - 0.45 * (radius / GALAXY.outerRadius));
      if (rng() < 0.14) {
        // A short feather branching off an arm, as real disks carry.
        tint[index * 4 + 3] = 3;
        angle =
          spiralAngleForRadius(radius) + armAngleForBranch(branch) + 0.45 + (rng() * 2 - 1) * 0.1;
      } else {
        angle =
          spiralAngleForRadius(radius) +
          armAngleForBranch(branch) +
          (rng() * 2 - 1) * width * (0.4 + 0.6 * rng());
      }
      height = gauss(rng) * (0.035 + radius * 0.025);
    }

    orbit[index * 4 + 0] = radius;
    orbit[index * 4 + 1] = angle;
    orbit[index * 4 + 2] = omegaForRadius(radius);
    orbit[index * 4 + 3] = height;

    const supergiant = rng() < 0.006;
    tint[index * 4 + 0] = rng();
    tint[index * 4 + 1] = supergiant
      ? 3.4 + rng() * 2
      : bulge
        ? 1.05 + rng() * 1.1
        : disk
          ? 0.6 + rng() * 0.9
          : 0.8 + rng() * 1.4;
    tint[index * 4 + 2] = rng() * TURN;
    if (tint[index * 4 + 3] !== 3) tint[index * 4 + 3] = branch;
  }

  return { count, orbit, tint };
}

/** A sparse, slowly turning spheroid of old stars around the bulge. */
export function makeHalo(count: number, seed: number): GalaxyData {
  const rng = makeRng(seed);
  const orbit = new Float32Array(count * 4);
  const tint = new Float32Array(count * 4);

  for (let index = 0; index < count; index += 1) {
    const radius = 0.05 + Math.pow(rng(), 0.8) * 0.9;
    orbit[index * 4 + 0] = radius;
    orbit[index * 4 + 1] = rng() * TURN;
    orbit[index * 4 + 2] = 0.05 / (0.5 + radius);
    orbit[index * 4 + 3] = gauss(rng) * (0.12 + radius * 0.45);
    tint[index * 4 + 0] = rng();
    tint[index * 4 + 1] = rng() < 0.04 ? 2.2 + rng() * 1.2 : 0.55 + rng() * 1.1;
    tint[index * 4 + 2] = rng() * TURN;
    tint[index * 4 + 3] = -2;
  }

  return { count, orbit, tint };
}

interface PatternOptions {
  offset: number;
  width: number;
  minRadius: number;
  sizeMin: number;
  sizeSpan: number;
}

function makePattern(count: number, seed: number, options: PatternOptions): GalaxyData {
  const rng = makeRng(seed);
  const orbit = new Float32Array(count * 4);
  const tint = new Float32Array(count * 4);

  for (let index = 0; index < count; index += 1) {
    const spread = Math.pow(rng(), 0.9);
    const radius = options.minRadius + spread * (GALAXY.outerRadius - options.minRadius);
    const branch = index % 2;
    const width = options.width * (1 - 0.4 * (radius / GALAXY.outerRadius));
    orbit[index * 4 + 0] = radius;
    orbit[index * 4 + 1] =
      spiralAngleForRadius(radius) +
      armAngleForBranch(branch) +
      options.offset +
      (rng() * 2 - 1) * width;
    orbit[index * 4 + 2] = omegaForRadius(radius);
    orbit[index * 4 + 3] = gauss(rng) * 0.03;
    tint[index * 4 + 0] = rng();
    tint[index * 4 + 1] = options.sizeMin + rng() * options.sizeSpan;
    tint[index * 4 + 2] = rng() * TURN;
    tint[index * 4 + 3] = branch;
  }

  return { count, orbit, tint };
}

/** Bright star-forming knots along the arms. */
export function makeKnots(count: number, seed: number): GalaxyData {
  return makePattern(count, seed, {
    offset: GALAXY.knotOffset,
    width: GALAXY.knotWidth,
    minRadius: 0.5,
    sizeMin: 2,
    sizeSpan: 4,
  });
}

/** Large, faint glows that give the arms their cloudy starlight. */
export function makeHaze(count: number, seed: number): GalaxyData {
  return makePattern(count, seed, {
    offset: GALAXY.hazeOffset,
    width: GALAXY.hazeWidth,
    minRadius: 0.25,
    sizeMin: 6,
    sizeSpan: 20,
  });
}

/** Faint stars and star streams beyond the disk, breaking its clean oval. */
export function makeOutskirts(count: number, seed: number): GalaxyData {
  const rng = makeRng(seed);
  const orbit = new Float32Array(count * 4);
  const tint = new Float32Array(count * 4);

  for (let index = 0; index < count; index += 1) {
    const stream = index % 4 === 0;
    const radius = stream ? 2.3 + gauss(rng) * 0.28 : 1.5 + Math.pow(rng(), 0.7) * 1.5;
    orbit[index * 4 + 0] = radius;
    orbit[index * 4 + 1] = stream ? 0.6 + Math.pow(rng(), 0.7) * 2.1 : rng() * TURN;
    orbit[index * 4 + 2] = 0.05 / (0.5 + radius);
    orbit[index * 4 + 3] = gauss(rng) * (stream ? 0.1 : 0.16);
    tint[index * 4 + 0] = rng();
    tint[index * 4 + 1] = 0.5 + rng() * 1.0;
    tint[index * 4 + 2] = rng() * TURN;
    tint[index * 4 + 3] = 4;
  }

  return { count, orbit, tint };
}

/** Distant field stars, far behind the galaxy. */
export function makeSky(count: number, seed: number): Float32Array {
  const rng = makeRng(seed);
  const data = new Float32Array(count * 4);
  for (let index = 0; index < count; index += 1) {
    data[index * 4 + 0] = (rng() * 2 - 1) * 6;
    data[index * 4 + 1] = (rng() * 2 - 1) * 4;
    data[index * 4 + 2] = -2.4 - rng() * 2;
    data[index * 4 + 3] = 0.5 + rng() * 2.2;
  }
  return data;
}
