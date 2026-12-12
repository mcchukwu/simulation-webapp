import { useParams } from 'react-router';
import { Page } from './Page';

export function Category() {
  const { slug = 'unknown' } = useParams();

  return (
    <Page eyebrow="Category" title={slug}>
      <p className="max-w-[60ch] text-lg text-muted-foreground">
        This category page will describe the field and list its simulations. Nothing is registered
        yet.
      </p>
    </Page>
  );
}
