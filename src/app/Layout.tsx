import { useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { Moon, Sun, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { navItemClass, textLinkClass, TextLink } from '@/components/ui/nav';
import { cn } from '@/lib/utils';
import { useTheme } from '../theme/useTheme';
import { BottomNav } from './BottomNav';
import { navigationSection } from './navigation';
import { PAGE_COLUMN } from './pageColumn';
import { REPOSITORY_URL, SITE_NAME } from './site';
import { SoundControl } from './SoundControl';
import { useHeaderHeight } from './useHeaderHeight';

/** The simulation route owns the viewport: no site header, no footer, no page gutters. */
function isStagePath(pathname: string): boolean {
  return pathname === '/sim' || pathname.startsWith('/sim/');
}

/** The home hero is full bleed too; the home page builds its own columns. */
function isFullBleedPath(pathname: string): boolean {
  return isStagePath(pathname) || pathname === '/';
}

export function Layout() {
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const headerRef = useRef<HTMLElement>(null);
  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  const stage = isStagePath(pathname);
  const fullBleed = isFullBleedPath(pathname);
  const section = navigationSection(pathname);

  useHeaderHeight(headerRef, pathname);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        className="fixed top-3 left-4 z-50 inline-flex min-h-11 -translate-y-[200%] items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground no-underline transition-transform duration-150 focus-visible:translate-y-0"
        href="#main"
      >
        Skip to content
      </a>

      {!stage ? (
        <header
          ref={headerRef}
          data-slot="site-header"
          className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md"
        >
          <div className="page-gutter mx-auto flex w-full max-w-[var(--content-width)] items-center gap-4 py-2">
            <Link
              className="inline-flex min-h-11 items-center font-display text-lg font-semibold tracking-tight text-foreground no-underline transition-colors hover:text-primary"
              to="/"
            >
              {SITE_NAME}
            </Link>

            <div className="ml-auto flex items-center gap-2">
              <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
                <Link
                  to="/"
                  className={navItemClass}
                  aria-current={section === 'home' ? 'page' : undefined}
                >
                  Home
                </Link>
                <Link
                  to="/explore"
                  className={navItemClass}
                  aria-current={section === 'explore' ? 'page' : undefined}
                >
                  Explore
                </Link>
              </nav>

              <div className="flex items-center gap-1">
                <SoundControl />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={toggleTheme}
                  aria-label={`Switch to ${nextTheme} theme`}
                >
                  {theme === 'dark' ? <Moon className="size-5" /> : <Sun className="size-5" />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Profile, coming soon"
                  className="hidden md:inline-flex"
                  disabled
                >
                  <User className="size-5" />
                </Button>
              </div>
            </div>
          </div>
        </header>
      ) : null}

      <main
        id="main"
        tabIndex={-1}
        className={cn('w-full flex-1', fullBleed ? 'p-0' : PAGE_COLUMN)}
      >
        <Outlet />
      </main>

      {!stage ? (
        <footer className="border-t border-border/70 bg-surface">
          <div className="page-gutter mx-auto flex w-full max-w-[var(--content-width)] flex-wrap items-center gap-x-6 gap-y-3 pt-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-6">
            <p className="max-w-[36ch] text-sm text-muted-foreground">
              A free, open source library of interactive 3D simulations with a game-like feel.
            </p>
            <nav className="ml-auto flex flex-wrap gap-x-5 max-sm:ml-0" aria-label="Footer">
              <TextLink to="/explore">Explore</TextLink>
              <TextLink to="/styleguide">Style guide</TextLink>
              <a className={textLinkClass} href={REPOSITORY_URL}>
                GitHub
              </a>
            </nav>
            <p className="basis-full text-xs text-muted-foreground">
              MIT licensed. Built in the open.
            </p>
          </div>
        </footer>
      ) : null}

      {!stage ? <BottomNav /> : null}
    </div>
  );
}
