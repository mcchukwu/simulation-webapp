import type { SimulationEntry } from '../../content/types';

export function countLabel(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** The hero's metrics line, derived from the catalogue instead of a literal. */
export function catalogueSummary(simulations: number, categories: number): string {
  return `${countLabel(simulations, 'live simulation')} · ${countLabel(categories, 'category', 'categories')}`;
}

export function categoryCounts(entries: readonly SimulationEntry[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    counts.set(entry.category, (counts.get(entry.category) ?? 0) + 1);
  }
  return counts;
}
