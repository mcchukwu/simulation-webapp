import type { Category, SimulationEntry } from '../content/types';

export interface CatalogueFilter {
  /** Category slug, or null for every field. */
  category: string | null;
  query: string;
}

function queryTerms(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

/**
 * Search covers the title, the summary and the category title, because those
 * are the words on the card. The long about text stays out.
 */
export function filterSimulations(
  entries: readonly SimulationEntry[],
  { category, query }: CatalogueFilter,
  categories: readonly Category[],
): SimulationEntry[] {
  const categoryTitles = new Map(categories.map((item) => [item.slug, item.title]));
  const terms = queryTerms(query);

  return entries.filter((entry) => {
    if (category !== null && entry.category !== category) {
      return false;
    }
    if (terms.length === 0) {
      return true;
    }

    const text = [entry.meta.title, entry.meta.summary, categoryTitles.get(entry.category) ?? '']
      .join(' ')
      .toLowerCase();

    return terms.every((term) => text.includes(term));
  });
}
