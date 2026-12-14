import { describe, expect, it } from 'vitest';
import { QUALITY_TIERS } from '../../../engine/quality';
import { gridSizeFor } from './grid';
import { definition } from './meta';
import { CFL_LIMIT, TANK_SIZE, courant } from './model';

function speedLimit(): number {
  const control = definition.controls.find((candidate) => candidate.id === 'speed');
  if (control?.kind !== 'range') throw new Error('speed control is missing');
  return control.max;
}

describe('tier grid', () => {
  it('steps down to a smaller odd grid at every tier', () => {
    const sizes = QUALITY_TIERS.map(gridSizeFor);
    for (let index = 0; index < sizes.length; index += 1) {
      expect(sizes[index]! % 2).toBe(1);
      if (index > 0) expect(sizes[index]!).toBeLessThan(sizes[index - 1]!);
    }
  });

  it('keeps the fastest wave under the stability limit at every tier', () => {
    const speed = speedLimit();
    for (const tier of QUALITY_TIERS) {
      const dx = TANK_SIZE / (gridSizeFor(tier) - 1);
      expect(courant(speed, 1 / 60, dx)).toBeLessThan(CFL_LIMIT);
    }
  });
});
