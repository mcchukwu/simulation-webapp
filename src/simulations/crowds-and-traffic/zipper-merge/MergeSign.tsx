import { TrafficCone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { mergePointLabel } from './readout';

interface MergeSignProps {
  flow: number;
  delay: number;
  conflicts: number;
  mergeAt: number;
  takeTurns: boolean;
  compact?: boolean;
  showHint?: boolean;
}

function delayText(delay: number): string {
  return delay >= 10 ? Math.round(delay).toString() : delay.toFixed(1);
}

export function MergeSign({
  flow,
  delay,
  conflicts,
  mergeAt,
  takeTurns,
  compact = false,
  showHint = false,
}: MergeSignProps) {
  if (compact) {
    return (
      <div role="group" aria-label="Live road report" className="grid grid-cols-3 gap-1">
        <div className="px-1">
          <p className="text-[0.625rem] leading-tight font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Flow
          </p>
          <p className="font-display text-lg leading-tight tabular-nums">
            {Math.round(flow)}
            <span className="ml-1 text-[0.625rem] font-normal text-muted-foreground">cars/min</span>
          </p>
        </div>
        <div className="border-l border-border/60 px-2">
          <p className="text-[0.625rem] leading-tight font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Delay
          </p>
          <p className="font-display text-lg leading-tight tabular-nums">
            {delayText(delay)}
            <span className="ml-1 text-[0.625rem] font-normal text-muted-foreground">s</span>
          </p>
        </div>
        <div className="border-l border-border/60 px-2">
          <p className="text-[0.625rem] leading-tight font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Conflicts
          </p>
          <p
            className={cn(
              'font-display text-lg leading-tight tabular-nums',
              conflicts > 0 && 'text-warning',
            )}
          >
            {Math.round(conflicts)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Live road report"
      data-slot="zipper-sign"
      className="overflow-hidden rounded-lg border-2 border-warning/70 bg-surface/95 text-foreground shadow-lg backdrop-blur-md"
    >
      <div className="flex items-center gap-2 border-b border-border/60 px-4 py-1.5">
        <TrafficCone className="size-4 text-warning" aria-hidden="true" />
        <span className="font-display text-[0.6875rem] font-semibold tracking-[0.16em] uppercase">
          Road report
        </span>
        <span className="ml-auto text-xs whitespace-nowrap text-muted-foreground">
          {mergePointLabel(mergeAt)} merge · {takeTurns ? 'Taking turns' : 'Free-for-all'}
        </span>
      </div>
      <div className="grid grid-cols-3 divide-x divide-border/60">
        <div className="px-4 py-2">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Flow
          </p>
          <p className="font-display text-2xl leading-tight tabular-nums">
            {Math.round(flow)}
            <span className="ml-1.5 text-xs font-normal text-muted-foreground">cars/min</span>
          </p>
        </div>
        <div className="px-4 py-2">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Delay
          </p>
          <p className="font-display text-2xl leading-tight tabular-nums">
            {delayText(delay)}
            <span className="ml-1.5 text-xs font-normal text-muted-foreground">s</span>
          </p>
        </div>
        <div className="px-4 py-2">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Conflicts
          </p>
          <p
            className={cn(
              'font-display text-2xl leading-tight tabular-nums',
              conflicts > 0 && 'text-warning',
            )}
          >
            {Math.round(conflicts)}
          </p>
        </div>
      </div>
      {showHint ? (
        <p className="border-t border-border/60 px-4 py-1.5 text-xs text-muted-foreground">
          Drag the cones. Tap a car to wave it in.
        </p>
      ) : null}
    </div>
  );
}
