import type { Category, SimulationMetadata } from './types';

export const makeCategory = (overrides: Partial<Category> = {}): Category => ({
  slug: 'chaos',
  title: 'Chaos',
  tagline: 'Tiny causes, enormous effects.',
  description: 'Small differences grow until the future is unrecognisable.',
  accent: 'warning',
  ambient: 'space',
  ...overrides,
});

export const makeMetadata = (overrides: Partial<SimulationMetadata> = {}): SimulationMetadata => ({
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

export const makeSimulation = (
  overrides: Partial<{ category: string; slug: string; definition: SimulationMetadata }> = {},
) => ({
  category: 'chaos',
  slug: 'lorenz',
  definition: makeMetadata(),
  ...overrides,
});

export const knownCategories = [makeCategory()];

export function text(problems: string[]): string {
  return problems.join('\n');
}
