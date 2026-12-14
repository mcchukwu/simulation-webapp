import { describe, expect, it } from 'vitest';
import type { Category, SimulationEntry } from '../content/types';
import { filterSimulations } from './filter';

function entry(category: string, slug: string, title: string, summary: string): SimulationEntry {
  return {
    category,
    slug,
    meta: {
      slug,
      title,
      summary,
      category,
      difficulty: 'beginner',
    },
    controls: [],
    load: async () => {
      throw new Error('the test entry cannot load a definition');
    },
  };
}

const categories: Category[] = [
  {
    slug: 'chaos',
    title: 'Chaos',
    tagline: 'Tiny causes, enormous effects.',
    description: 'Systems that look steady until you look closely.',
    accent: 'warning',
    ambient: 'space',
  },
  {
    slug: 'waves-and-light',
    title: 'Waves and light',
    tagline: 'Energy on the move.',
    description: 'Patterns that form when waves meet.',
    accent: 'info',
    ambient: 'water',
  },
];

const entries: SimulationEntry[] = [
  entry('chaos', 'lorenz', 'Lorenz attractor', 'Six nearby starts separate into a butterfly.'),
  entry('chaos', 'double-pendulum', 'Double pendulum', 'A second arm turns order into chaos.'),
  entry('waves-and-light', 'ripple-tank', 'Ripple tank', 'Interference patterns cross the water.'),
];

function filter(category: string | null, query: string): SimulationEntry[] {
  return filterSimulations(entries, { category, query }, categories);
}

describe('filterSimulations', () => {
  it('returns every simulation in registry order when nothing is chosen', () => {
    expect(filter(null, '').map((item) => item.slug)).toEqual([
      'lorenz',
      'double-pendulum',
      'ripple-tank',
    ]);
  });

  it('keeps only the chosen category', () => {
    expect(filter('chaos', '').map((item) => item.slug)).toEqual(['lorenz', 'double-pendulum']);
  });

  it('matches a title regardless of case', () => {
    expect(filter(null, 'LoReNz').map((item) => item.slug)).toEqual(['lorenz']);
  });

  it('matches words in the summary', () => {
    expect(filter(null, 'interference').map((item) => item.slug)).toEqual(['ripple-tank']);
  });

  it('matches the category title', () => {
    expect(filter(null, 'waves').map((item) => item.slug)).toEqual(['ripple-tank']);
  });

  it('requires every term to match, across fields', () => {
    expect(filter(null, 'chaos butterfly').map((item) => item.slug)).toEqual(['lorenz']);
    expect(filter(null, 'chaos ripples')).toEqual([]);
  });

  it('trims the query and ignores runs of spaces', () => {
    expect(filter(null, '  lorenz   attractor ').map((item) => item.slug)).toEqual(['lorenz']);
    expect(filter(null, '   ').map((item) => item.slug)).toEqual([
      'lorenz',
      'double-pendulum',
      'ripple-tank',
    ]);
  });

  it('applies the category and the query together', () => {
    expect(filter('waves-and-light', 'lorenz')).toEqual([]);
    expect(filter('waves-and-light', 'ripple').map((item) => item.slug)).toEqual(['ripple-tank']);
  });

  it('returns nothing for an unknown category', () => {
    expect(filter('not-a-category', '')).toEqual([]);
  });
});
