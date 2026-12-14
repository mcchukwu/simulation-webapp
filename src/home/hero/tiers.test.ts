import { describe, expect, it } from 'vitest';
import { HERO_TIERS, heroTierIndexFor } from './tiers';
import { QUALITY_TIERS } from '../../engine/quality';

describe('heroTierIndexFor', () => {
  it('maps high to the strongest galaxy and medium to the typical one', () => {
    expect(heroTierIndexFor(QUALITY_TIERS[0]!)).toBe(0); // high
    expect(heroTierIndexFor(QUALITY_TIERS[1]!)).toBe(1); // medium
  });

  it('maps every tier below medium to the weakest galaxy', () => {
    for (const tier of QUALITY_TIERS.slice(2)) {
      expect(heroTierIndexFor(tier)).toBe(2);
    }
  });
});

describe('HERO_TIERS', () => {
  it('drops every population from strong to typical to weak', () => {
    expect(HERO_TIERS).toHaveLength(3);
    for (let index = 1; index < HERO_TIERS.length; index += 1) {
      const previous = HERO_TIERS[index - 1]!;
      const current = HERO_TIERS[index]!;
      expect(current.stars).toBeLessThan(previous.stars);
      expect(current.haze).toBeLessThan(previous.haze);
      expect(current.knots).toBeLessThan(previous.knots);
      expect(current.halo).toBeLessThan(previous.halo);
      expect(current.outskirts).toBeLessThan(previous.outskirts);
      expect(current.sky).toBeLessThan(previous.sky);
    }
  });

  it('keeps the decided star counts', () => {
    expect(HERO_TIERS.map((tier) => tier.stars)).toEqual([147_456, 65_536, 16_384]);
    expect(HERO_TIERS.map((tier) => tier.sky)).toEqual([3_600, 2_200, 1_200]);
  });
});
