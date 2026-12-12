import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useTheme } from '../theme/useTheme';
import { MoonIcon, SoundIcon, SunIcon } from './icons';
import { REPOSITORY_URL, SITE_NAME } from './site';
import './layout.css';

/** The simulation route is a full-bleed stage; everything else uses the content cap. */
function isFullBleedPath(pathname: string): boolean {
  return pathname === '/sim' || pathname.startsWith('/sim/');
}

export function Layout() {
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <div className="site-header__inner">
          <Link className="site-brand" to="/">
            {SITE_NAME}
          </Link>

          <nav className="site-nav" aria-label="Primary">
            <NavLink
              to="/explore"
              className={({ isActive }) =>
                isActive ? 'site-nav__link is-active' : 'site-nav__link'
              }
            >
              Explore
            </NavLink>
          </nav>

          <div className="site-actions">
            {/* The sound engine arrives in a later step. The control stays visible but disabled. */}
            <button
              type="button"
              className="icon-button"
              aria-label="Sound, coming soon"
              title="Sound is coming soon"
              disabled
            >
              <SoundIcon />
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={toggleTheme}
              aria-label={`Switch to ${nextTheme} theme`}
              title={`Switch to ${nextTheme} theme`}
            >
              {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
            </button>
          </div>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className={isFullBleedPath(pathname) ? 'site-main site-main--full-bleed' : 'site-main'}
      >
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="site-footer__inner">
          <p className="site-footer__about">
            A free, open source library of interactive 3D simulations with a game-like feel.
          </p>
          <nav className="site-footer__links" aria-label="Footer">
            <Link to="/explore">Explore</Link>
            <Link to="/styleguide">Style guide</Link>
            <a href={REPOSITORY_URL}>GitHub</a>
          </nav>
          <p className="site-footer__license">MIT licensed. Built in the open.</p>
        </div>
      </footer>
    </div>
  );
}
