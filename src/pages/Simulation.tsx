import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { PAGE_COLUMN } from '../app/pageColumn';
import { findSimulation } from '../content/registry';
import { SimulationStage } from '../playground/SimulationStage';
import { Page } from './Page';

export function Simulation() {
  const { slug = '' } = useParams();
  const entry = useMemo(() => findSimulation(slug), [slug]);

  if (!entry) {
    return (
      <div className={PAGE_COLUMN}>
        <Page eyebrow="Simulation" title="Simulation not found">
          <p className="max-w-[60ch] text-lg text-muted-foreground">
            There is no simulation with the address <code>{slug || '(empty)'}</code>.
          </p>
          <p>
            <Link to="/explore">Browse every simulation</Link>
          </p>
        </Page>
      </div>
    );
  }

  return <SimulationStage key={entry.slug} entry={entry} />;
}
