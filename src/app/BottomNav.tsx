import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Compass, Home, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { navigationSection, type NavigationSection } from './navigation';

const ITEMS = [
  { section: 'home', to: '/', label: 'Home', Icon: Home },
  { section: 'explore', to: '/explore', label: 'Explore', Icon: Compass },
] as const;

interface BottomNavProps {
  preview?: boolean;
  previewSection?: NavigationSection;
  label?: string;
}

export function BottomNav({ preview = false, previewSection, label = 'Primary' }: BottomNavProps) {
  const { pathname } = useLocation();
  const active = previewSection ?? navigationSection(pathname);
  const gridRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, visible: false });

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) {
      return;
    }

    const measure = () => {
      const current = grid.querySelector<HTMLElement>('[aria-current="page"]');
      if (!current) {
        setIndicator((value) => ({ ...value, visible: false }));
        return;
      }
      setIndicator({
        left: current.offsetLeft,
        width: current.offsetWidth,
        visible: true,
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, [active]);

  return (
    <nav
      aria-label={label}
      data-slot="bottom-nav"
      className={cn(
        'glass p-1.5',
        preview
          ? 'relative mx-auto w-full max-w-sm'
          : 'fixed inset-x-0 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto w-[calc(100%-2rem)] max-w-md md:hidden',
      )}
    >
      <div ref={gridRef} className="relative grid grid-cols-3 gap-1">
        <span
          data-slot="bottom-nav-indicator"
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 rounded-md border border-[color-mix(in_oklch,var(--accent)_35%,transparent)] bg-[color-mix(in_oklch,var(--accent)_10%,transparent)] transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none"
          style={{
            width: indicator.width,
            opacity: indicator.visible ? 1 : 0,
            transform: `translateX(${indicator.left}px)`,
          }}
        />
        {ITEMS.map(({ section, to, label: itemLabel, Icon }) => (
          <Link
            key={to}
            to={to}
            aria-current={active === section ? 'page' : undefined}
            className="relative z-10 inline-flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-md px-2 text-[11px] font-semibold text-muted-foreground no-underline transition-colors hover:text-foreground aria-[current=page]:text-foreground"
          >
            <Icon className="size-5" aria-hidden="true" />
            <span>{itemLabel}</span>
          </Link>
        ))}
        <button
          type="button"
          disabled
          aria-label="Profile, coming soon"
          className="relative z-10 inline-flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-md bg-transparent px-2 text-[11px] font-semibold text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          <User className="size-5" aria-hidden="true" />
          <span>Profile</span>
        </button>
      </div>
    </nav>
  );
}
