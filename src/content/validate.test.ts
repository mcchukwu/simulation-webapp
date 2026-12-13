import { describe, expect, it } from 'vitest';
import type { Category, SimulationMetadata } from './types';
import { categoryProblems, simulationProblems } from './validate';

const category = (overrides: Partial<Category> = {}): Category => ({
  slug: 'chaos',
  title: 'Chaos',
  tagline: 'Tiny causes, enormous effects.',
  description: 'Small differences grow until the future is unrecognisable.',
  accent: 'warning',
  ambient: 'space',
  ...overrides,
});

const metadata = (overrides: Partial<SimulationMetadata> = {}): SimulationMetadata => ({
  meta: {
    slug: 'lorenz',
    title: 'Lorenz attractor',
    summary: 'Follow a particle as it circles a butterfly.',
    category: 'chaos',
    difficulty: 'beginner',
  },
  controls: [
    { kind: 'range', id: 'speed', label: 'Speed', min: 0.1, max: 4, step: 0.1, default: 1 },
  ],
  ambient: 'space',
  ...overrides,
});

const simulation = (
  overrides: Partial<{ category: string; slug: string; definition: SimulationMetadata }> = {},
) => ({
  category: 'chaos',
  slug: 'lorenz',
  definition: metadata(),
  ...overrides,
});

const knownCategories = [category()];

function text(problems: string[]): string {
  return problems.join('\n');
}

describe('categoryProblems', () => {
  it('accepts a well formed category', () => {
    expect(categoryProblems([{ slug: 'chaos', category: category() }])).toEqual([]);
  });

  it('accepts an empty discovery', () => {
    expect(categoryProblems([])).toEqual([]);
  });

  it('rejects a slug that differs from the file name', () => {
    const problems = categoryProblems([{ slug: 'chaos', category: category({ slug: 'chaos-2' }) }]);
    expect(text(problems)).toContain(
      'categories/chaos.ts: slug "chaos-2" must match the file name "chaos"',
    );
  });

  it.each(['title', 'tagline', 'description'] as const)('rejects an empty %s', (field) => {
    const problems = categoryProblems([{ slug: 'chaos', category: category({ [field]: ' ' }) }]);
    expect(text(problems)).toContain(`categories/chaos.ts: ${field} must not be empty`);
  });

  it('rejects an accent that is not a colour tone', () => {
    const bad = { ...category(), accent: 'bg' } as unknown as Category;
    const problems = categoryProblems([{ slug: 'chaos', category: bad }]);
    expect(text(problems)).toContain('categories/chaos.ts: accent "bg" is not a colour tone');
  });

  it('rejects an unknown ambient profile', () => {
    const bad = { ...category(), ambient: 'lava' } as unknown as Category;
    const problems = categoryProblems([{ slug: 'chaos', category: bad }]);
    expect(text(problems)).toContain(
      'categories/chaos.ts: ambient "lava" is not an ambient profile',
    );
  });

  it('rejects duplicate category slugs', () => {
    const problems = categoryProblems([
      { slug: 'chaos', category: category() },
      { slug: 'chaos', category: category() },
    ]);
    expect(text(problems)).toContain('categories/chaos.ts: duplicate category slug "chaos"');
  });
});

describe('simulationProblems', () => {
  it('accepts a well formed simulation', () => {
    expect(simulationProblems([simulation()], knownCategories)).toEqual([]);
  });

  it('accepts an empty discovery', () => {
    expect(simulationProblems([], knownCategories)).toEqual([]);
  });

  it('rejects a slug that differs from the folder name', () => {
    const problems = simulationProblems(
      [simulation({ definition: metadata({ meta: { ...metadata().meta, slug: 'lorenz-2' } }) })],
      knownCategories,
    );
    expect(text(problems)).toContain(
      'chaos/lorenz: meta.slug "lorenz-2" must match the folder name "lorenz"',
    );
  });

  it('rejects a category that differs from the folder', () => {
    const problems = simulationProblems(
      [
        simulation({
          definition: metadata({ meta: { ...metadata().meta, category: 'waves-and-light' } }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain(
      'chaos/lorenz: meta.category "waves-and-light" must match the folder "chaos"',
    );
  });

  it('rejects an unknown category', () => {
    const problems = simulationProblems([simulation({ category: 'sounds' })], knownCategories);
    expect(text(problems)).toContain('sounds/lorenz: unknown category "sounds"');
  });

  it('rejects an empty title and summary', () => {
    const problems = simulationProblems(
      [
        simulation({
          definition: metadata({ meta: { ...metadata().meta, title: '', summary: ' ' } }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain('chaos/lorenz: meta.title must not be empty');
    expect(text(problems)).toContain('chaos/lorenz: meta.summary must not be empty');
  });

  it('rejects an unknown difficulty', () => {
    const bad = {
      ...metadata().meta,
      difficulty: 'impossible',
    } as unknown as SimulationMetadata['meta'];
    const problems = simulationProblems(
      [simulation({ definition: metadata({ meta: bad }) })],
      knownCategories,
    );
    expect(text(problems)).toContain(
      'chaos/lorenz: difficulty "impossible" is not beginner, intermediate or advanced',
    );
  });

  it('rejects an unknown ambient profile', () => {
    const problems = simulationProblems(
      [simulation({ definition: metadata({ ambient: 'lava' as never }) })],
      knownCategories,
    );
    expect(text(problems)).toContain('chaos/lorenz: ambient "lava" is not an ambient profile');
  });

  it('rejects duplicate simulation slugs', () => {
    const problems = simulationProblems([simulation(), simulation()], knownCategories);
    expect(text(problems)).toContain('chaos/lorenz: duplicate simulation slug "lorenz"');
  });

  it('rejects a range whose minimum is not below its maximum', () => {
    const problems = simulationProblems(
      [
        simulation({
          definition: metadata({
            controls: [
              { kind: 'range', id: 'speed', label: 'Speed', min: 4, max: 4, step: 0.1, default: 4 },
            ],
          }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain(
      'chaos/lorenz: control "speed": range min 4 must be below max 4',
    );
  });

  it('rejects a range default outside its bounds', () => {
    const problems = simulationProblems(
      [
        simulation({
          definition: metadata({
            controls: [
              { kind: 'range', id: 'speed', label: 'Speed', min: 0, max: 4, step: 0.1, default: 5 },
            ],
          }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain('chaos/lorenz: control "speed": default 5 is outside 0 to 4');
  });

  it('rejects a range step that is not positive', () => {
    const problems = simulationProblems(
      [
        simulation({
          definition: metadata({
            controls: [
              { kind: 'range', id: 'speed', label: 'Speed', min: 0, max: 4, step: 0, default: 1 },
            ],
          }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain('chaos/lorenz: control "speed": step 0 must be positive');
  });

  it('rejects a range with a non-finite bound', () => {
    const problems = simulationProblems(
      [
        simulation({
          definition: metadata({
            controls: [
              {
                kind: 'range',
                id: 'speed',
                label: 'Speed',
                min: Number.NaN,
                max: 4,
                step: 0.1,
                default: 1,
              },
            ],
          }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain('chaos/lorenz: control "speed": range values must be finite');
  });

  it('rejects a choice default that is not an option', () => {
    const problems = simulationProblems(
      [
        simulation({
          definition: metadata({
            controls: [
              {
                kind: 'choice',
                id: 'mode',
                label: 'Mode',
                options: [
                  { value: 'a', label: 'A' },
                  { value: 'b', label: 'B' },
                ],
                default: 'c',
              },
            ],
          }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain(
      'chaos/lorenz: control "mode": default "c" is not one of the options',
    );
  });

  it('rejects a choice with no options', () => {
    const problems = simulationProblems(
      [
        simulation({
          definition: metadata({
            controls: [{ kind: 'choice', id: 'mode', label: 'Mode', options: [], default: 'a' }],
          }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain('chaos/lorenz: control "mode": options must not be empty');
  });

  it('rejects duplicate choice values', () => {
    const problems = simulationProblems(
      [
        simulation({
          definition: metadata({
            controls: [
              {
                kind: 'choice',
                id: 'mode',
                label: 'Mode',
                options: [
                  { value: 'a', label: 'A' },
                  { value: 'a', label: 'A again' },
                ],
                default: 'a',
              },
            ],
          }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain(
      'chaos/lorenz: control "mode": option value "a" appears more than once',
    );
  });

  it('rejects a toggle default that is not a boolean', () => {
    const bad = {
      kind: 'toggle',
      id: 'on',
      label: 'On',
      default: 'yes',
    } as unknown as SimulationMetadata['controls'][number];
    const problems = simulationProblems(
      [simulation({ definition: metadata({ controls: [bad] }) })],
      knownCategories,
    );
    expect(text(problems)).toContain('chaos/lorenz: control "on": default must be true or false');
  });

  it('rejects duplicate control ids', () => {
    const problems = simulationProblems(
      [
        simulation({
          definition: metadata({
            controls: [
              { kind: 'toggle', id: 'on', label: 'On', default: true },
              { kind: 'toggle', id: 'on', label: 'On again', default: false },
            ],
          }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain('chaos/lorenz: control "on": duplicate control id "on"');
  });

  it('rejects an empty control label', () => {
    const problems = simulationProblems(
      [
        simulation({
          definition: metadata({
            controls: [{ kind: 'toggle', id: 'on', label: ' ', default: true }],
          }),
        }),
      ],
      knownCategories,
    );
    expect(text(problems)).toContain('chaos/lorenz: control "on": label must not be empty');
  });

  it('accepts choice and toggle controls', () => {
    const problems = simulationProblems(
      [
        simulation({
          definition: metadata({
            controls: [
              {
                kind: 'choice',
                id: 'mode',
                label: 'Mode',
                options: [
                  { value: 'a', label: 'A' },
                  { value: 'b', label: 'B' },
                ],
                default: 'b',
              },
              { kind: 'toggle', id: 'trails', label: 'Trails', default: true },
            ],
          }),
        }),
      ],
      knownCategories,
    );
    expect(problems).toEqual([]);
  });
});
