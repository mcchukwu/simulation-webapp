import { Page } from './Page';

export function Explore() {
  return (
    <Page eyebrow="Catalogue" title="Explore simulations">
      <p className="page__lede">
        Every simulation will be listed here, grouped by category and filterable by name. The
        registry that feeds this page arrives in a later step.
      </p>
    </Page>
  );
}
