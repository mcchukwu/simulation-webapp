import { useParams } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TextLink } from '@/components/ui/nav';
import { StatusCard } from '@/components/ui/status-card';
import { CONTRIBUTING_URL, SITE_NAME } from '../app/site';
import { useDocumentTitle } from '../app/useDocumentTitle';
import { SimulationGrid } from '../catalogue/SimulationGrid';
import { countLabel } from '../catalogue/counts';
import { TONE_BADGE } from '../catalogue/tone';
import { allCategories, allSimulations, simulationsIn } from '../content/registry';
import { Page } from './Page';

const categories = allCategories();
const simulations = allSimulations();

export function Category() {
  const { slug = '' } = useParams();
  const category = categories.find((item) => item.slug === slug) ?? null;

  useDocumentTitle(`${category?.title ?? 'Category not found'} | ${SITE_NAME}`);

  if (!category) {
    return (
      <Page eyebrow="Category" title="Category not found">
        <p className="max-w-[60ch] text-lg text-muted-foreground">
          There is no field with the address <code>{slug || '(empty)'}</code>.
        </p>
        <p>
          <TextLink to="/explore">Browse every simulation</TextLink>
        </p>
      </Page>
    );
  }

  const entries = simulationsIn(category.slug, simulations);

  return (
    <Page eyebrow="Category" title={category.title}>
      <p className="max-w-[60ch] text-lg text-muted-foreground">{category.description}</p>

      <div className="flex flex-wrap items-center gap-3">
        <Badge variant={TONE_BADGE[category.accent]}>
          {countLabel(entries.length, 'simulation')}
        </Badge>
        <TextLink to="/explore">All simulations</TextLink>
      </div>

      {entries.length > 0 ? (
        <SimulationGrid entries={entries} categories={categories} className="mt-2" />
      ) : (
        <StatusCard
          className="mt-2"
          title="Nothing here yet"
          description={`${category.title} has no scenes yet. It is one of the fields waiting for its first contribution.`}
          action={
            <Button asChild variant="secondary" size="sm">
              <a href={CONTRIBUTING_URL} target="_blank" rel="noreferrer">
                Build the first one
              </a>
            </Button>
          }
        />
      )}
    </Page>
  );
}
