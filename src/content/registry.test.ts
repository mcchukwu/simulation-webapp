import { describe, expect, it } from 'vitest';
import type { SimulationEntry } from './types';
import {
  allCategories,
  discoveredCategories,
  discoveredSimulations,
  findSimulation,
  categoryNeighbours,
  neighbours,
  readDefinition,
  readUi,
  simulationsIn,
} from './registry';
import { categoryProblems, simulationProblems } from './validate';
import { makeCategory } from './validate.fixtures';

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

const chaosA = entry('chaos', 'a');
const wavesB = entry('waves-and-light', 'b');
const fixtureEntries = [wavesB, chaosA];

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

  it('keeps every optional ui.tsx inside a simulation folder', () => {
    const moduleFolders = Object.keys(import.meta.glob('../simulations/*/*/index.ts')).map(
      folderOf,
    );
    const uiFolders = Object.keys(import.meta.glob('../simulations/*/*/ui.tsx')).map(folderOf);
    for (const folder of uiFolders) {
      expect(moduleFolders).toContain(folder);
    }
  });
});

describe('allCategories', () => {
  const chaos = makeCategory({ slug: 'chaos' });
  const waves = makeCategory({ slug: 'waves-and-light', title: 'Waves and light' });
  const shuffled = [
    { slug: 'waves-and-light', category: waves },
    { slug: 'chaos', category: chaos },
  ];

  it('returns the categories in slug order', () => {
    expect(allCategories(shuffled)).toEqual([chaos, waves]);
  });

  it('keeps the discovered catalogue sorted and unique', () => {
    const slugs = allCategories().map(({ slug }) => slug);
    expect(slugs).toEqual([...slugs].sort());
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe('simulationsIn', () => {
  it('returns only the simulations in one category', () => {
    expect(simulationsIn('chaos', fixtureEntries)).toEqual([chaosA]);
  });

  it('returns nothing for a category with no simulations', () => {
    expect(simulationsIn('chaos', [wavesB])).toEqual([]);
  });

  it('returns nothing for a category that does not exist', () => {
    expect(simulationsIn('sounds', fixtureEntries)).toEqual([]);
  });
});

describe('findSimulation', () => {
  it('finds a simulation by slug', () => {
    expect(findSimulation('a', fixtureEntries)).toBe(chaosA);
  });

  it('returns undefined when nothing matches', () => {
    expect(findSimulation('not-a-simulation', fixtureEntries)).toBeUndefined();
  });

  it('searches only the entries it is given', () => {
    const lorenz = entry('chaos', 'lorenz');
    expect(findSimulation('lorenz', [lorenz])).toBe(lorenz);
    expect(findSimulation('not-a-simulation', [lorenz])).toBeUndefined();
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

describe('readUi', () => {
  it('returns the default component export', () => {
    function CustomUi() {
      return null;
    }
    const module = { default: CustomUi };
    expect(readUi('chaos/lorenz/ui.tsx', module)).toBe(CustomUi);
  });

  const badUiModules: [string, unknown][] = [
    ['an empty module', undefined],
    ['no default export', {}],
    ['a default export that is not a component function', { default: {} }],
  ];

  it.each(badUiModules)('rejects %s', (_label, module) => {
    expect(() => readUi('chaos/lorenz/ui.tsx', module)).toThrow(
      'chaos/lorenz/ui.tsx must default-export a UI component',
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

  it('keeps category navigation inside the category and wraps there', () => {
    expect(categoryNeighbours('chaos', 'm', shuffled)).toEqual({
      previous: chaosZ,
      next: chaosZ,
    });
    expect(categoryNeighbours('chaos', 'z', shuffled)).toEqual({
      previous: chaosM,
      next: chaosM,
    });
    expect(categoryNeighbours('life-and-swarms', 'b', shuffled)).toEqual({
      previous: null,
      next: null,
    });
    expect(categoryNeighbours('chaos', 'missing', shuffled)).toEqual({
      previous: null,
      next: null,
    });
  });
});
