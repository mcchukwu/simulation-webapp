import { describe, expect, it } from 'vitest';
import type { SimulationEntry } from '../../content/types';
import { catalogueSummary, categoryCounts, countLabel } from './catalogue';

function entry(category: string, slug: string): SimulationEntry {
  return {
    category,
    slug,
    meta: {
      slug,
      title: slug,
      summary: 'A test simulation.',
      category,
      difficulty: 'beginner',
    },
    controls: [],
    load: async () => {
      throw new Error('the test entry cannot load a definition');
    },
  };
}

describe('countLabel', () => {
  it('uses the singular for one', () => {
    expect(countLabel(1, 'simulation')).toBe('1 simulation');
  });

  it('uses the plural for zero and more than one', () => {
    expect(countLabel(0, 'simulation')).toBe('0 simulations');
    expect(countLabel(2, 'simulation')).toBe('2 simulations');
  });

  it('takes an irregular plural', () => {
    expect(countLabel(1, 'category', 'categories')).toBe('1 category');
    expect(countLabel(8, 'category', 'categories')).toBe('8 categories');
  });
});

describe('catalogueSummary', () => {
  it('matches the line the hero shows today', () => {
    expect(catalogueSummary(1, 8)).toBe('1 live simulation · 8 categories');
  });

  it('follows the counts', () => {
    expect(catalogueSummary(0, 0)).toBe('0 live simulations · 0 categories');
    expect(catalogueSummary(2, 1)).toBe('2 live simulations · 1 category');
  });
});

describe('categoryCounts', () => {
  it('counts the simulations in each category', () => {
    const counts = categoryCounts([
      entry('chaos', 'lorenz'),
      entry('chaos', 'pendulum'),
      entry('waves-and-light', 'ripple-tank'),
    ]);
    expect(counts.get('chaos')).toBe(2);
    expect(counts.get('waves-and-light')).toBe(1);
  });

  it('leaves categories with no simulations uncounted', () => {
    expect(categoryCounts([]).size).toBe(0);
    expect(categoryCounts([entry('chaos', 'lorenz')]).get('waves-and-light')).toBeUndefined();
  });
});
