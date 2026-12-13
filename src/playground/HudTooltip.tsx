import type { ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

/** A tooltip for HUD keys, with the keyboard shortcut shown in a kbd chip. */
export function HudTooltip({
  label,
  shortcut,
  children,
}: {
  label: string;
  shortcut?: string;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>
        {label}
        {shortcut ? <kbd data-slot="kbd">{shortcut}</kbd> : null}
      </TooltipContent>
    </Tooltip>
  );
}
