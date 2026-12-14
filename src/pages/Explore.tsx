import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { StatusCard } from '@/components/ui/status-card';
import { CONTRIBUTING_URL, SITE_NAME } from '../app/site';
import { useDocumentTitle } from '../app/useDocumentTitle';
import { SimulationGrid } from '../catalogue/SimulationGrid';
import { categoryCounts, countLabel } from '../catalogue/counts';
import { filterSimulations } from '../catalogue/filter';
import { allCategories, allSimulations } from '../content/registry';
import { ExploreFilters } from './ExploreFilters';
import { Page } from './Page';

const simulations = allSimulations();
const categories = allCategories();
const counts = categoryCounts(simulations);

export function Explore() {
  useDocumentTitle(`Explore simulations | ${SITE_NAME}`);
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const results = useMemo(
    () => filterSimulations(simulations, { category, query }, categories),
    [category, query],
  );
  const totalInCategory = useMemo(
    () => filterSimulations(simulations, { category, query: '' }, categories).length,
    [category],
  );

  const selected = categories.find((item) => item.slug === category) ?? null;
  const filtering = category !== null || query.trim() !== '';

  function resetFilters() {
    setCategory(null);
    setQuery('');
  }

  const empty =
    simulations.length === 0
      ? {
          title: 'The catalogue is empty',
          description: 'The first scene is on its way. Every simulation is one folder and one PR.',
          action: (
            <Button asChild variant="secondary" size="sm">
              <a href={CONTRIBUTING_URL} target="_blank" rel="noreferrer">
                Build the first one
              </a>
            </Button>
          ),
        }
      : category !== null && totalInCategory === 0
        ? {
            title: `Nothing in ${selected?.title ?? 'this field'} yet`,
            description: 'This field is waiting for its first scene. Try another one.',
            action: (
              <Button type="button" variant="secondary" size="sm" onClick={resetFilters}>
                Show every simulation
              </Button>
            ),
          }
        : {
            title: 'No matches',
            description: query.trim()
              ? `Nothing matches "${query.trim()}".`
              : 'Nothing is left after the filters.',
            action: (
              <Button type="button" variant="secondary" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            ),
          };

  return (
    <Page eyebrow="Catalogue" title="Explore simulations">
      <p className="max-w-[60ch] text-lg text-muted-foreground">
        Every scene in the lab, in one place. Search by name or idea, or narrow the list to a field.
      </p>

      <ExploreFilters
        categories={categories}
        counts={counts}
        total={simulations.length}
        category={category}
        query={query}
        onCategoryChange={setCategory}
        onQueryChange={setQuery}
      />

      <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-muted-foreground">
          {countLabel(results.length, 'simulation')}
        </p>
        {filtering ? (
          <Button type="button" variant="link" size="sm" onClick={resetFilters}>
            Clear filters
          </Button>
        ) : null}
      </div>

      {results.length > 0 ? (
        <SimulationGrid entries={results} categories={categories} className="mt-6" />
      ) : (
        <StatusCard
          className="mt-6"
          title={empty.title}
          description={empty.description}
          action={empty.action}
        />
      )}
    </Page>
  );
}
