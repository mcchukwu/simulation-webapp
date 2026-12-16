import type { SimulationDefinition, SimUiComponent } from '../engine/contract';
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

interface UiModule {
  default?: SimUiComponent;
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
const uiModules = import.meta.glob<UiModule>('../simulations/*/*/ui.tsx');

function compare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function byCategoryThenSlug(
  left: { category: string; slug: string },
  right: { category: string; slug: string },
): number {
  return compare(left.category, right.category) || compare(left.slug, right.slug);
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
  .sort(byCategoryThenSlug);

/** A lazy module can lie about its type; this names the file when it does. */
export function readDefinition(path: string, module: unknown): SimulationDefinition {
  const definition = (module as { default?: Partial<SimulationDefinition> } | undefined)?.default;
  if (!definition || typeof definition.create !== 'function') {
    throw new Error(`${path} must default-export a definition with a create function`);
  }
  return definition as SimulationDefinition;
}

export function readUi(path: string, module: unknown): SimUiComponent {
  const component = (module as { default?: unknown } | undefined)?.default;
  if (typeof component !== 'function') {
    throw new Error(`${path} must default-export a UI component`);
  }
  return component as SimUiComponent;
}

function entryFor({ category, slug, definition }: DiscoveredSimulation): SimulationEntry {
  const globPath = `../simulations/${category}/${slug}/index.ts`;
  const path = `${category}/${slug}/index.ts`;
  const uiGlobPath = `../simulations/${category}/${slug}/ui.tsx`;
  const uiPath = `${category}/${slug}/ui.tsx`;
  const loadUiModule = uiModules[uiGlobPath];

  const entry: SimulationEntry = {
    ...definition,
    category,
    slug,
    load: async () => {
      const load = definitionModules[globPath];
      if (!load) {
        throw new Error(`${path} is missing`);
      }
      return readDefinition(path, await load());
    },
  };

  if (loadUiModule) {
    entry.loadUi = async () => readUi(uiPath, await loadUiModule());
  }

  return entry;
}

export function allSimulations(): SimulationEntry[] {
  return discoveredSimulations.map(entryFor).sort(byCategoryThenSlug);
}

export function allCategories(
  categories: readonly DiscoveredCategory[] = discoveredCategories,
): Category[] {
  return categories
    .map(({ category }) => category)
    .sort((left, right) => compare(left.slug, right.slug));
}

export function simulationsIn(
  category: string,
  entries: readonly SimulationEntry[] = allSimulations(),
): SimulationEntry[] {
  return entries.filter((entry) => entry.category === category);
}

export function findSimulation(
  slug: string,
  entries: readonly SimulationEntry[] = allSimulations(),
): SimulationEntry | undefined {
  return entries.find((entry) => entry.slug === slug);
}

export interface Neighbours {
  previous: SimulationEntry | null;
  next: SimulationEntry | null;
}

export function categoryNeighbours(
  category: string,
  slug: string,
  entries: readonly SimulationEntry[] = allSimulations(),
): Neighbours {
  return neighbours(
    slug,
    entries.filter((entry) => entry.category === category),
  );
}

/** Wraps, so the arrow keys keep cycling through the catalogue. */
export function neighbours(
  slug: string,
  entries: readonly SimulationEntry[] = allSimulations(),
): Neighbours {
  const sorted = [...entries].sort(byCategoryThenSlug);
  const index = sorted.findIndex((entry) => entry.slug === slug);

  if (index === -1 || sorted.length < 2) {
    return { previous: null, next: null };
  }

  const previousIndex = (index - 1 + sorted.length) % sorted.length;
  const nextIndex = (index + 1) % sorted.length;

  return { previous: sorted[previousIndex] ?? null, next: sorted[nextIndex] ?? null };
}
