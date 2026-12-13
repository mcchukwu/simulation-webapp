import { describe, expect, it } from 'vitest';
import type { SimulationMetadata } from './types';
import { knownCategories, makeMetadata, makeSimulation, text } from './validate.fixtures';
import { simulationProblems } from './validate';

describe('simulationProblems', () => {
  it('accepts a well formed simulation', () => {
    expect(simulationProblems([makeSimulation()], knownCategories)).toEqual([]);
  });

  it('accepts an empty discovery', () => {
    expect(simulationProblems([], knownCategories)).toEqual([]);
  });

  it('rejects a folder slug that is not lowercase kebab-case', () => {
    const problems = simulationProblems(
      [
        makeSimulation({
          slug: 'Lorenz',
          definition: makeMetadata({ meta: { ...makeMetadata().meta, slug: 'Lorenz' } }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain('chaos/Lorenz: folder "Lorenz" is not lowercase kebab-case');
  });

  it('rejects a slug that differs from the folder name', () => {
    const problems = simulationProblems(
      [
        makeSimulation({
          definition: makeMetadata({ meta: { ...makeMetadata().meta, slug: 'lorenz-2' } }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain(
      'chaos/lorenz: meta.slug "lorenz-2" must match the folder name "lorenz"',
    );
  });

  it('rejects a category that differs from the folder', () => {
    const problems = simulationProblems(
      [
        makeSimulation({
          definition: makeMetadata({
            meta: { ...makeMetadata().meta, category: 'waves-and-light' },
          }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain(
      'chaos/lorenz: meta.category "waves-and-light" must match the folder "chaos"',
    );
  });

  it('rejects an unknown category', () => {
    const problems = simulationProblems([makeSimulation({ category: 'sounds' })], knownCategories);
    expect(text(problems)).toContain('sounds/lorenz: unknown category "sounds"');
  });

  it('rejects an empty title and summary', () => {
    const problems = simulationProblems(
      [
        makeSimulation({
          definition: makeMetadata({ meta: { ...makeMetadata().meta, title: '', summary: ' ' } }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain('chaos/lorenz: meta.title must not be empty');
    expect(text(problems)).toContain('chaos/lorenz: meta.summary must not be empty');
  });

  it('rejects an unknown difficulty', () => {
    const meta = {
      ...makeMetadata().meta,
      difficulty: 'impossible',
    } as unknown as SimulationMetadata['meta'];
    const problems = simulationProblems(
      [makeSimulation({ definition: makeMetadata({ meta }) })],
      knownCategories,
    );
    expect(text(problems)).toContain(
      'chaos/lorenz: difficulty "impossible" is not beginner, intermediate or advanced',
    );
  });

  it('rejects an unknown ambient profile', () => {
    const problems = simulationProblems(
      [makeSimulation({ definition: makeMetadata({ ambient: 'lava' as never }) })],
      knownCategories,
    );
    expect(text(problems)).toContain('chaos/lorenz: ambient "lava" is not an ambient profile');
  });

  it('rejects duplicate simulation slugs', () => {
    const problems = simulationProblems([makeSimulation(), makeSimulation()], knownCategories);
    expect(text(problems)).toContain('chaos/lorenz: duplicate simulation slug "lorenz"');
  });
});
