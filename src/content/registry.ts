import type { SimulationDefinition } from '../engine/contract';
import type { Category, SimulationEntry, SimulationMetadata } from './types';

interface CategoryModule {
  category: Category;
}

interface MetaModule {
  definition: SimulationMetadata;
}

interface DefinitionModule {
  default: SimulationDefinition;
}

export interface DiscoveredCategory {
  slug: string;
  category: Category;
}

export interface DiscoveredSimulation {
  category: string;
  slug: string;
  definition: SimulationMetadata;
}

const categoryModules = import.meta.glob<CategoryModule>('../categories/*.ts', { eager: true });
const metaModules = import.meta.glob<MetaModule>('../simulations/*/*/meta.ts', { eager: true });
const definitionModules = import.meta.glob<DefinitionModule>('../simulations/*/*/index.ts');

function compare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function categorySlugFromPath(path: string): string {
  const file = path.split('/').pop() ?? path;
  return file.replace(/\.ts$/, '');
}

function simulationSlugsFromPath(path: string): { category: string; slug: string } {
  const parts = path.split('/');
  return { category: parts.at(-3) ?? '', slug: parts.at(-2) ?? '' };
}

export const discoveredCategories: readonly DiscoveredCategory[] = Object.entries(categoryModules)
  .map(([path, module]) => {
    if (!module.category) {
      throw new Error(`${path} must export a category`);
    }
    return { slug: categorySlugFromPath(path), category: module.category };
  })
  .sort((left, right) => compare(left.slug, right.slug));

export const discoveredSimulations: readonly DiscoveredSimulation[] = Object.entries(metaModules)
  .map(([path, module]) => {
    if (!module.definition) {
      throw new Error(`${path} must export a definition`);
    }
    return { ...simulationSlugsFromPath(path), definition: module.definition };
  })
  .sort((left, right) => compare(left.category, right.category) || compare(left.slug, right.slug));

function entryFor({ category, slug, definition }: DiscoveredSimulation): SimulationEntry {
  const path = `../simulations/${category}/${slug}/index.ts`;

  return {
    ...definition,
    category,
    slug,
    load: async () => {
      const load = definitionModules[path];
      if (!load) {
        throw new Error(`${category}/${slug} has no index.ts`);
      }
      const module = await load();
      return module.default;
    },
  };
}

/** Every discovered simulation, ordered by category slug then simulation slug. */
export function allSimulations(): SimulationEntry[] {
  return discoveredSimulations
    .map(entryFor)
    .sort(
      (left, right) => compare(left.category, right.category) || compare(left.slug, right.slug),
    );
}

/** Every category, ordered by slug. */
export function allCategories(): Category[] {
  return discoveredCategories
    .map(({ category }) => category)
    .sort((left, right) => compare(left.slug, right.slug));
}

export function simulationsIn(category: string): SimulationEntry[] {
  return allSimulations().filter((entry) => entry.category === category);
}

export function findSimulation(slug: string): SimulationEntry | undefined {
  return allSimulations().find((entry) => entry.slug === slug);
}

export interface Neighbours {
  previous: SimulationEntry | null;
  next: SimulationEntry | null;
}

/** The simulations either side of one in catalogue order, wrapping at both ends. */
export function neighbours(
  slug: string,
  entries: readonly SimulationEntry[] = allSimulations(),
): Neighbours {
  const sorted = [...entries].sort(
    (left, right) => compare(left.category, right.category) || compare(left.slug, right.slug),
  );
  const index = sorted.findIndex((entry) => entry.slug === slug);

  if (index === -1 || sorted.length < 2) {
    return { previous: null, next: null };
  }

  const previousIndex = (index - 1 + sorted.length) % sorted.length;
  const nextIndex = (index + 1) % sorted.length;

  return { previous: sorted[previousIndex] ?? null, next: sorted[nextIndex] ?? null };
}
