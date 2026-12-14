import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { Moon, Sun, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { navItemClass } from '@/components/ui/nav';
import { cn } from '@/lib/utils';
import { useTheme } from '../theme/useTheme';
import { BottomNav } from './BottomNav';
import { navigationSection } from './navigation';
import { PAGE_COLUMN } from './pageColumn';
import { SITE_NAME, SOCIAL_LINKS } from './site';
import { SoundControl } from './SoundControl';
import { SocialIcon } from './SocialIcon';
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
  const home = pathname === '/';
  const fullBleed = isFullBleedPath(pathname);
  const section = navigationSection(pathname);
  const [scrolled, setScrolled] = useState(false);
  const overHero = home && !scrolled;

  useHeaderHeight(headerRef, pathname);

  // The home header floats over the hero until the page scrolls, then becomes glass.
  useEffect(() => {
    if (!home) {
      setScrolled(false);
      return;
    }
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [home]);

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
          data-over-hero={overHero ? 'true' : undefined}
          className={cn(
            'z-30',
            home ? 'fixed inset-x-0 top-0' : 'sticky top-0',
            overHero
              ? 'bg-transparent'
              : 'border-b border-border/70 bg-background/85 backdrop-blur-md',
          )}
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
          <div className="page-gutter mx-auto flex w-full max-w-[var(--content-width)] flex-col items-center gap-2 pt-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))] text-center md:flex-row md:items-center md:gap-3 md:pb-6 md:text-left">
            <nav
              className="order-1 flex flex-wrap items-center justify-center gap-1 md:order-2 md:ml-auto"
              aria-label="Social"
            >
              {SOCIAL_LINKS.map(({ name, url }) => (
                <Button key={name} asChild variant="ghost" size="icon" aria-label={name}>
                  <a href={url} target="_blank" rel="noreferrer">
                    <SocialIcon name={name} className="size-5" />
                  </a>
                </Button>
              ))}
            </nav>
            <p className="order-2 text-sm text-muted-foreground md:order-1">
              © 2026 {SITE_NAME}. MIT licensed. Built in the open.
            </p>
          </div>
        </footer>
      ) : null}

      {!stage ? <BottomNav /> : null}
    </div>
  );
}
