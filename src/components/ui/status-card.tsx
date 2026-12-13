import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StatusCardProps {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

/** One card for loading, failure and empty states. */
export function StatusCard({ title, description, action, className }: StatusCardProps) {
  return (
    <div
      role="status"
      className={cn(
        'glass grid max-w-[38ch] justify-items-center gap-2 px-5 py-4 text-center',
        className,
      )}
    >
      <p className="font-display text-sm font-semibold text-foreground">{title}</p>
      <p className="text-sm text-muted-foreground">{description}</p>
      {action}
    </div>
  );
}
