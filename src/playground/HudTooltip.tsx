import type { ComponentProps, ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type TooltipSide = ComponentProps<typeof TooltipContent>['side'];

/** A tooltip for HUD keys, with the keyboard shortcut shown in a kbd chip. */
export function HudTooltip({
  label,
  shortcut,
  side,
  children,
}: {
  label: string;
  shortcut?: string;
  side?: TooltipSide;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side}>
        {label}
        {shortcut ? <kbd data-slot="kbd">{shortcut}</kbd> : null}
      </TooltipContent>
    </Tooltip>
  );
}
