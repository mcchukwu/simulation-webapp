import { useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Moon, Sun, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useTheme } from '../theme/useTheme';
import { REPOSITORY_URL, SITE_NAME } from './site';
import { useHeaderHeight } from './useHeaderHeight';

/** The simulation route is a full-bleed stage; everything else uses the content cap. */
function isFullBleedPath(pathname: string): boolean {
  return pathname === '/sim' || pathname.startsWith('/sim/');
}

export function Layout() {
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const headerRef = useRef<HTMLElement>(null);
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  useHeaderHeight(headerRef);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        className="fixed top-3 left-4 z-50 inline-flex min-h-11 -translate-y-[200%] items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground no-underline transition-transform duration-150 focus-visible:translate-y-0"
        href="#main"
      >
        Skip to content
      </a>

      <header
        ref={headerRef}
        className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md"
      >
        <div className="page-gutter mx-auto flex w-full max-w-[var(--content-width)] items-center gap-4 py-2">
          <Link
            className="inline-flex min-h-11 items-center font-display text-lg font-semibold tracking-tight text-foreground no-underline transition-colors hover:text-primary"
            to="/"
          >
            {SITE_NAME}
          </Link>

          <nav className="ml-auto" aria-label="Primary">
            <NavLink
              to="/explore"
              className={({ isActive }) =>
                cn(
                  'inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-muted-foreground no-underline transition-colors hover:bg-surface hover:text-foreground',
                  isActive && 'text-foreground shadow-[inset_0_-2px_0_var(--accent)]',
                )
              }
            >
              Explore
            </NavLink>
          </nav>

          <div className="flex items-center gap-1">
            {/* The sound engine arrives in a later step. The control stays visible but disabled. */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Sound, coming soon"
              title="Sound is coming soon"
              disabled
            >
              <Volume2 className="size-5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${nextTheme} theme`}
              title={`Switch to ${nextTheme} theme`}
            >
              {theme === 'dark' ? <Moon className="size-5" /> : <Sun className="size-5" />}
            </Button>
          </div>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className={cn(
          'w-full flex-1',
          isFullBleedPath(pathname)
            ? 'p-0'
            : 'page-gutter mx-auto max-w-[var(--content-width)] pt-20 pb-24',
        )}
      >
        <Outlet />
      </main>

      <footer className="border-t border-border/70 bg-surface">
        <div className="page-gutter mx-auto flex w-full max-w-[var(--content-width)] flex-wrap items-center gap-x-6 gap-y-3 py-6">
          <p className="max-w-[36ch] text-sm text-muted-foreground">
            A free, open source library of interactive 3D simulations with a game-like feel.
          </p>
          <nav className="ml-auto flex flex-wrap gap-x-5 max-sm:ml-0" aria-label="Footer">
            <Link
              className="inline-flex min-h-11 items-center text-sm text-muted-foreground no-underline transition-colors hover:text-primary"
              to="/explore"
            >
              Explore
            </Link>
            <Link
              className="inline-flex min-h-11 items-center text-sm text-muted-foreground no-underline transition-colors hover:text-primary"
              to="/styleguide"
            >
              Style guide
            </Link>
            <a
              className="inline-flex min-h-11 items-center text-sm text-muted-foreground no-underline transition-colors hover:text-primary"
              href={REPOSITORY_URL}
            >
              GitHub
            </a>
          </nav>
          <p className="basis-full text-xs text-muted-foreground">
            MIT licensed. Built in the open.
          </p>
        </div>
      </footer>
    </div>
  );
}
