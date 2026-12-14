import { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { Category } from '../content/types';

interface FilterChipProps {
  active: boolean;
  count: number;
  onClick: () => void;
  children: string;
}

function FilterChip({ active, count, onClick, children }: FilterChipProps) {
  return (
    <Button
      type="button"
      size="sm"
      variant={active ? 'secondary' : 'outline'}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'gap-1.5',
        active &&
          'border-primary/45 bg-[color-mix(in_oklch,var(--accent)_12%,var(--glass))] font-semibold text-primary',
      )}
    >
      {children}
      <span className="text-xs text-muted-foreground">{count}</span>
    </Button>
  );
}

interface ExploreFiltersProps {
  categories: readonly Category[];
  counts: ReadonlyMap<string, number>;
  total: number;
  category: string | null;
  query: string;
  onCategoryChange: (category: string | null) => void;
  onQueryChange: (query: string) => void;
}

export function ExploreFilters({
  categories,
  counts,
  total,
  category,
  query,
  onCategoryChange,
  onQueryChange,
}: ExploreFiltersProps) {
  const chipRow = useRef<HTMLDivElement>(null);

  // A reset selects All, which can be scrolled out of the strip on phones.
  useEffect(() => {
    if (category === null) {
      chipRow.current?.scrollTo({ left: 0 });
    }
  }, [category]);

  return (
    <section
      aria-labelledby="filters-title"
      className="grid gap-5 rounded-lg border border-border bg-card p-4 md:p-6"
    >
      <h2 id="filters-title" className="sr-only">
        Filters
      </h2>

      <div className="grid gap-2 md:max-w-md">
        <label htmlFor="explore-search" className="text-sm font-medium">
          Search
        </label>
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="explore-search"
            type="text"
            inputMode="search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Title, summary or field"
            className={cn('pl-9', query !== '' && 'pr-12')}
          />
          {query !== '' ? (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Clear search"
              onClick={() => onQueryChange('')}
              className="absolute top-0 right-0"
            >
              <X aria-hidden className="size-4" />
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-2">
        <p id="explore-category-label" className="text-sm font-medium">
          Category
        </p>
        <div
          ref={chipRow}
          role="group"
          aria-labelledby="explore-category-label"
          className="-m-1.5 flex gap-2 overflow-x-auto overscroll-x-contain p-1.5 sm:m-0 sm:flex-wrap sm:overflow-visible sm:p-0"
        >
          <FilterChip
            active={category === null}
            count={total}
            onClick={() => onCategoryChange(null)}
          >
            All
          </FilterChip>
          {categories.map((item) => (
            <FilterChip
              key={item.slug}
              active={category === item.slug}
              count={counts.get(item.slug) ?? 0}
              onClick={() => onCategoryChange(item.slug)}
            >
              {item.title}
            </FilterChip>
          ))}
        </div>
      </div>
    </section>
  );
}
