import { Link } from 'react-router';
import { Page } from './Page';

export function NotFound() {
  return (
    <Page eyebrow="404" title="Page not found">
      <p className="page__lede">That route does not exist. The address may be mistyped or moved.</p>
      <p className="page__actions">
        <Link className="btn btn-secondary" to="/">
          Back home
        </Link>
      </p>
    </Page>
  );
}
