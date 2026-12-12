import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { SITE_NAME } from '../app/site';
import { Page } from './Page';

export function Home() {
  return (
    <Page eyebrow={SITE_NAME} title="Play with how the world works.">
      <p className="max-w-[60ch] text-lg text-muted-foreground">
        A free, open source library of interactive 3D simulations. The first experiments are being
        built; the catalogue and the full-screen playground arrive in the next steps.
      </p>
      <p className="flex flex-wrap gap-3">
        <Button asChild>
          <Link to="/explore">Explore simulations</Link>
        </Button>
      </p>
    </Page>
  );
}
