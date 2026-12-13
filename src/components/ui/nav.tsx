import type * as React from 'react';
import { Link, NavLink } from 'react-router';
import { cn } from '@/lib/utils';

/** Shared by the header and the style guide. Active is a soft tint, not an underline. */
export const navItemClass =
  'inline-flex min-h-11 items-center rounded-md border border-transparent px-3 text-sm font-semibold text-muted-foreground no-underline transition-colors hover:bg-surface hover:text-foreground aria-[current=page]:border-[color-mix(in_oklch,var(--accent)_35%,transparent)] aria-[current=page]:bg-[color-mix(in_oklch,var(--accent)_10%,transparent)] aria-[current=page]:text-foreground';

export const textLinkClass =
  'inline-flex min-h-11 items-center text-sm text-muted-foreground no-underline transition-colors hover:text-primary';

interface NavItemProps extends Omit<React.ComponentProps<typeof NavLink>, 'className'> {
  className?: string;
}

export function NavItem({ className, ...props }: NavItemProps) {
  return <NavLink className={cn(navItemClass, className)} {...props} />;
}

interface TextLinkProps extends Omit<React.ComponentProps<typeof Link>, 'className'> {
  className?: string;
}

export function TextLink({ className, ...props }: TextLinkProps) {
  return <Link className={cn(textLinkClass, className)} {...props} />;
}
