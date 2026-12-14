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
      <div className="relative grid grid-cols-3 gap-1">
        {ITEMS.map(({ section, to, label: itemLabel, Icon }) => (
          <Link
            key={to}
            to={to}
            aria-current={active === section ? 'page' : undefined}
            className="relative z-10 inline-flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-md px-2 text-[11px] font-semibold text-muted-foreground no-underline transition-colors hover:text-foreground aria-[current=page]:text-primary"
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
