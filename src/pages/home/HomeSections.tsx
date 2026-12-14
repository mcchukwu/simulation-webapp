import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { CONTRIBUTING_URL } from '../../app/site';
import { CategoryCard } from '../../catalogue/CategoryCard';
import { SimulationGrid } from '../../catalogue/SimulationGrid';
import { categoryCounts } from '../../catalogue/counts';
import { allCategories, allSimulations } from '../../content/registry';

const simulations = allSimulations();
const categories = allCategories();
const counts = categoryCounts(simulations);

export function HomeSections() {
  return (
    <div
      data-slot="home-sections"
      className="page-gutter mx-auto w-full max-w-[var(--content-width)] pt-16 pb-24 md:pt-24"
    >
      <section aria-labelledby="play-now-title">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-display text-sm font-semibold tracking-[0.12em] text-primary uppercase">
              Catalogue
            </p>
            <h2 id="play-now-title" className="mt-2 text-3xl">
              Play now
            </h2>
            <p className="mt-3 max-w-[52ch] text-muted-foreground">
              Each scene starts moving on its own. Pick one, drag the sliders, and watch the system
              answer.
            </p>
          </div>
          <Button asChild variant="ghost">
            <Link to="/explore">See all simulations</Link>
          </Button>
        </header>

        <SimulationGrid entries={simulations} categories={categories} className="mt-8" />
      </section>

      <section aria-labelledby="categories-title" className="mt-20">
        <header>
          <p className="font-display text-sm font-semibold tracking-[0.12em] text-primary uppercase">
            Fields
          </p>
          <h2 id="categories-title" className="mt-2 text-3xl">
            Categories
          </h2>
          <p className="mt-3 max-w-[52ch] text-muted-foreground">
            Every simulation belongs to a field. These counts grow as the library does.
          </p>
        </header>

        <ul
          data-slot="category-grid"
          className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {categories.map((category) => (
            <li key={category.slug} className="h-full">
              <CategoryCard category={category} count={counts.get(category.slug) ?? 0} />
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="contribute-title"
        className="mt-20 overflow-hidden rounded-lg border border-border bg-card"
      >
        <div className="tone-accent relative">
          <div aria-hidden className="category-glow absolute inset-0" />
          <div className="relative flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between md:p-10">
            <div className="max-w-[58ch]">
              <h2 id="contribute-title" className="text-2xl">
                Build the next scene.
              </h2>
              <p className="mt-3 text-muted-foreground">
                A simulation is one folder and one pull request. The contributor guide covers the
                scaffold, the data model and the checks.
              </p>
            </div>
            <Button asChild>
              <a href={CONTRIBUTING_URL} target="_blank" rel="noreferrer">
                Read the contributor guide
              </a>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
