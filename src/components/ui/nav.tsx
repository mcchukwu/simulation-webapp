import type * as React from 'react';
import { Link, NavLink } from 'react-router';
import { cn } from '@/lib/utils';

/** Shared by the header and the style guide. Active is accent text, with no underline or fill. */
export const navItemClass =
  'relative inline-flex min-h-11 items-center rounded-md px-3 text-sm font-semibold text-muted-foreground no-underline transition-colors hover:bg-[color-mix(in_oklch,var(--glass)_55%,transparent)] hover:text-foreground aria-[current=page]:text-primary';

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
