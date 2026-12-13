import { describe, expect, it } from 'vitest';
import type { SimulationEntry } from './types';
import {
  allCategories,
  discoveredCategories,
  discoveredSimulations,
  findSimulation,
  neighbours,
  simulationsIn,
} from './registry';
import { categoryProblems, simulationProblems } from './validate';

const entry = (category: string, slug: string): SimulationEntry => ({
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
});

const folderOf = (path: string): string => path.split('/').slice(0, -1).join('/');

describe('discovery', () => {
  it('validates every category file', () => {
    expect(categoryProblems(discoveredCategories)).toEqual([]);
  });

  it('validates every simulation folder', () => {
    expect(simulationProblems(discoveredSimulations, allCategories())).toEqual([]);
  });

  it('found a category file for every category', () => {
    expect(discoveredCategories.map(({ slug }) => slug).sort()).toEqual(
      allCategories()
        .map(({ slug }) => slug)
        .sort(),
    );
    expect(discoveredCategories.length).toBeGreaterThan(0);
  });

  it('pairs every meta.ts with an index.ts', () => {
    const metaFolders = Object.keys(import.meta.glob('../simulations/*/*/meta.ts'))
      .map(folderOf)
      .sort();
    const moduleFolders = Object.keys(import.meta.glob('../simulations/*/*/index.ts'))
      .map(folderOf)
      .sort();
    expect(metaFolders).toEqual(moduleFolders);
  });
});

describe('allCategories', () => {
  it('returns the eight planned categories in slug order', () => {
    expect(allCategories().map(({ slug }) => slug)).toEqual([
      'chaos',
      'crowds-and-traffic',
      'electricity-and-magnetism',
      'fluids-and-particles',
      'gravity-and-space',
      'life-and-swarms',
      'math-and-probability',
      'waves-and-light',
    ]);
  });
});

describe('simulationsIn', () => {
  it('returns nothing for a category with no simulations', () => {
    expect(simulationsIn('chaos')).toEqual([]);
  });

  it('returns nothing for a category that does not exist', () => {
    expect(simulationsIn('sounds')).toEqual([]);
  });
});

describe('findSimulation', () => {
  it('returns undefined when nothing matches', () => {
    expect(findSimulation('lorenz')).toBeUndefined();
  });
});

describe('neighbours', () => {
  it('returns no neighbours when nothing matches', () => {
    expect(neighbours('lorenz', [])).toEqual({ previous: null, next: null });
  });

  it('returns no neighbours for a single simulation', () => {
    expect(neighbours('a', [entry('chaos', 'a')])).toEqual({ previous: null, next: null });
  });

  it('sorts by category then slug and wraps at both ends', () => {
    const entries = [entry('chaos', 'c'), entry('chaos', 'a'), entry('chaos', 'b')];

    expect(neighbours('b', entries)).toEqual({
      previous: entries[1],
      next: entries[0],
    });
    expect(neighbours('a', entries)).toEqual({
      previous: entries[0],
      next: entries[2],
    });
    expect(neighbours('c', entries)).toEqual({
      previous: entries[2],
      next: entries[1],
    });
  });

  it('returns nothing for an unknown slug alongside known entries', () => {
    expect(neighbours('missing', [entry('chaos', 'a'), entry('chaos', 'b')])).toEqual({
      previous: null,
      next: null,
    });
  });
});
