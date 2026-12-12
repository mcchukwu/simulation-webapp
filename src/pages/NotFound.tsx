import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Page } from './Page';

export function NotFound() {
  return (
    <Page eyebrow="404" title="Page not found">
      <p className="max-w-[60ch] text-lg text-muted-foreground">
        That route does not exist. The address may be mistyped or moved.
      </p>
      <p className="flex flex-wrap gap-3">
        <Button variant="secondary" asChild>
          <Link to="/">Back home</Link>
        </Button>
      </p>
    </Page>
  );
}
