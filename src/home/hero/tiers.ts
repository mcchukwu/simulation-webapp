import type { QualityTier } from '../../engine/quality';

export interface HeroTier {
  /** Spiral stars in the disk. */
  stars: number;
  /** Cloudy haze sprites that smooth the arms. */
  haze: number;
  /** Bright nebula knots along the arms. */
  knots: number;
  /** Old stars in the spheroid around the bulge. */
  halo: number;
  /** Faint stars beyond the disk. */
  outskirts: number;
  /** Distant sky stars behind the galaxy. */
  sky: number;
}

/** The three galaxy fields, strongest first, aligned with the governor tiers. */
export const HERO_TIERS: readonly HeroTier[] = [
  { stars: 147_456, haze: 3_072, knots: 320, halo: 4_096, outskirts: 4_608, sky: 3_600 },
  { stars: 65_536, haze: 1_365, knots: 180, halo: 1_800, outskirts: 2_048, sky: 2_200 },
  { stars: 16_384, haze: 341, knots: 90, halo: 450, outskirts: 512, sky: 1_200 },
];

/** Picks the galaxy tier for a governor tier: high, medium, everything below. */
export function heroTierIndexFor(tier: QualityTier): number {
  switch (tier.id) {
    case 'high':
      return 0;
    case 'medium':
      return 1;
    default:
      return 2;
  }
}
