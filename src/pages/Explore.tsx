import { Page } from './Page';

export function Explore() {
  return (
    <Page eyebrow="Catalogue" title="Explore simulations">
      <p className="max-w-[60ch] text-lg text-muted-foreground">
        Every simulation will be listed here, grouped by category and filterable by name. The
        registry that feeds this page arrives in a later step.
      </p>
    </Page>
  );
}
