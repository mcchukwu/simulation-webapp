import { useParams } from 'react-router';
import { Page } from './Page';

export function Category() {
  const { slug = 'unknown' } = useParams();

  return (
    <Page eyebrow="Category" title={slug}>
      <p className="page__lede">
        This category page will describe the field and list its simulations. Nothing is registered
        yet.
      </p>
    </Page>
  );
}
