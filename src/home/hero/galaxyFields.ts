import { makeRng } from '../../engine/rng';
import {
  GALAXY,
  TURN,
  armAngleForBranch,
  gauss,
  omegaForRadius,
  spiralAngleForRadius,
  type GalaxyData,
} from './galaxy';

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
