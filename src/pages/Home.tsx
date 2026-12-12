import { Link } from 'react-router';
import { SITE_NAME } from '../app/site';
import { Page } from './Page';

export function Home() {
  return (
    <Page eyebrow={SITE_NAME} title="Play with how the world works.">
      <p className="page__lede">
        A free, open source library of interactive 3D simulations. The first experiments are being
        built; the catalogue and the full-screen playground arrive in the next steps.
      </p>
      <p className="page__actions">
        <Link className="btn btn-primary" to="/explore">
          Explore simulations
        </Link>
      </p>
    </Page>
  );
}
