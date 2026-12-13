import { Badge } from '@/components/ui/badge';
import type { SimMeta } from '../engine/contract';
import { AboutSimulation } from './AboutSimulation';
import { categoryLabel, sentenceCase } from './labels';

/** The reading column under the stage, sharing its text with the info drawer. */
export function AboutSection({ meta }: { meta: SimMeta }) {
  return (
    <section
      id="about-simulation"
      className="page-gutter mx-auto max-w-[var(--reading-width)] scroll-mt-24 py-16"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="accent">{categoryLabel(meta.category)}</Badge>
        <Badge variant="neutral">{sentenceCase(meta.difficulty)}</Badge>
      </div>
      <h2 className="mt-3 text-3xl">About this simulation</h2>
      <p className="mt-3 text-lg text-muted-foreground">{meta.summary}</p>
      <div className="mt-8">
        <AboutSimulation meta={meta} />
      </div>
    </section>
  );
}
