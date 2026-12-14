import { cn } from '@/lib/utils';
import type { Category, SimulationEntry } from '../content/types';
import { SimulationCard } from './SimulationCard';

interface SimulationGridProps {
  entries: readonly SimulationEntry[];
  categories: readonly Category[];
  className?: string;
}

/** The shared card grid behind home, explore and the category pages. */
export function SimulationGrid({ entries, categories, className }: SimulationGridProps) {
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));

  return (
    <ul
      data-slot="simulation-grid"
      className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3', className)}
    >
      {entries.map((entry) => {
        const category = categoryBySlug.get(entry.category);
        if (!category) return null;
        return (
          <li key={entry.slug} className="h-full">
            <SimulationCard entry={entry} category={category} />
          </li>
        );
      })}
    </ul>
  );
}
