import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { HudTooltip } from './HudTooltip';

/** The neighbour data the edge navigation needs, without pulling in the scene. */
export interface StageNeighbour {
  slug: string;
  title: string;
}

interface StageEdgeNavProps {
  previous: StageNeighbour | null;
  next: StageNeighbour | null;
  onNavigate(slug: string): void;
  className?: string;
}

interface EdgeChipProps {
  direction: 'previous' | 'next';
  neighbour: StageNeighbour | null;
  onNavigate(slug: string): void;
}

function EdgeChip({ direction, neighbour, onNavigate }: EdgeChipProps) {
  const previous = direction === 'previous';
  const Icon = previous ? ChevronLeft : ChevronRight;
  const label = previous ? 'Previous' : 'Next';
  const name = previous ? 'Previous simulation' : 'Next simulation';

  const button = (
    <button
      type="button"
      data-sfx="nav"
      aria-label={neighbour ? `${name}: ${neighbour.title}` : name}
      disabled={!neighbour}
      onClick={() => neighbour && onNavigate(neighbour.slug)}
      className={cn(
        'group/edge pointer-events-auto inline-flex h-11 min-w-11 cursor-pointer items-center rounded-full disabled:cursor-not-allowed disabled:opacity-50',
        previous ? 'justify-start' : 'justify-end',
      )}
    >
      <span
        className={cn(
          'inline-flex h-8 items-center gap-1 rounded-full border border-border/80 bg-background/85 px-2 text-xs font-semibold text-foreground shadow-sm backdrop-blur-md transition-colors',
          neighbour && 'group-hover/edge:bg-background',
          !previous && 'flex-row-reverse',
        )}
      >
        <Icon className="size-4 shrink-0 text-muted-foreground" />
        <span className="hidden sm:inline">{label}</span>
      </span>
    </button>
  );

  return (
    <HudTooltip
      side="bottom"
      label={
        neighbour
          ? `${label}: ${neighbour.title}`
          : `${label}: no other simulation in this category`
      }
    >
      {button}
    </HudTooltip>
  );
}

/** Category previous and next, far enough from the canvas centre to stay out of the way. */
export function StageEdgeNav({ previous, next, onNavigate, className }: StageEdgeNavProps) {
  return (
    <TooltipProvider>
      <nav
        data-slot="stage-edge-nav"
        aria-label="Simulation"
        className={cn('pointer-events-none flex items-center justify-between gap-4', className)}
      >
        <EdgeChip direction="previous" neighbour={previous} onNavigate={onNavigate} />
        <EdgeChip direction="next" neighbour={next} onNavigate={onNavigate} />
      </nav>
    </TooltipProvider>
  );
}
