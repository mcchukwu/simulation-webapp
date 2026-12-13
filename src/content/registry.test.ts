import { describe, expect, it } from 'vitest';
import type { SimulationEntry } from './types';
import {
  allCategories,
  discoveredCategories,
  discoveredSimulations,
  findSimulation,
  neighbours,
  readDefinition,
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

describe('readDefinition', () => {
  it('returns the default export when create is a function', () => {
    const definition = {
      create: () => {
        throw new Error('create is not called');
      },
    };
    expect(readDefinition('chaos/lorenz/index.ts', { default: definition })).toBe(definition);
  });

  const badModules: [string, unknown][] = [
    ['an empty module', undefined],
    ['no default export', {}],
    ['no create function', { default: {} }],
    ['a create that is not a function', { default: { create: 'yes' } }],
  ];

  it.each(badModules)('rejects %s', (_label, module) => {
    expect(() => readDefinition('chaos/lorenz/index.ts', module)).toThrow(
      'chaos/lorenz/index.ts must default-export a definition with a create function',
    );
  });
});

describe('neighbours', () => {
  it('returns no neighbours when nothing matches', () => {
    expect(neighbours('lorenz', [])).toEqual({ previous: null, next: null });
  });

  it('returns no neighbours for a single simulation', () => {
    expect(neighbours('a', [entry('chaos', 'a')])).toEqual({ previous: null, next: null });
  });

  const chaosM = entry('chaos', 'm');
  const chaosZ = entry('chaos', 'z');
  const lifeB = entry('life-and-swarms', 'b');
  const wavesA = entry('waves-and-light', 'a');
  const shuffled = [wavesA, chaosZ, lifeB, chaosM];

  it('orders by category before slug', () => {
    expect(neighbours('z', shuffled)).toEqual({ previous: chaosM, next: lifeB });
    expect(neighbours('b', shuffled)).toEqual({ previous: chaosZ, next: wavesA });
  });

  it('wraps at both ends', () => {
    expect(neighbours('m', shuffled)).toEqual({ previous: wavesA, next: chaosZ });
    expect(neighbours('a', shuffled)).toEqual({ previous: lifeB, next: chaosM });
  });

  it('returns nothing for an unknown slug alongside known entries', () => {
    expect(neighbours('missing', shuffled)).toEqual({ previous: null, next: null });
  });
});
