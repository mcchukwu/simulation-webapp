import { useParams } from 'react-router';
import { Page } from './Page';

export function Simulation() {
  const { slug = 'unknown' } = useParams();

  return (
    <Page eyebrow="Simulation" title={slug}>
      <p className="max-w-[60ch] text-lg text-muted-foreground">
        This route becomes the full-bleed simulation stage, with the canvas, HUD and controls built
        by the engine. The shell already lets the page opt out of the content width.
      </p>
    </Page>
  );
}
