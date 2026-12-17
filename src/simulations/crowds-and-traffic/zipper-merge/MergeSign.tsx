import { ChevronDown, ChevronUp, TrafficCone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { mergePointPhrase } from './readout';

interface MergeSignProps {
  flow: number;
  delay: number;
  conflicts: number;
  mergeAt: number;
  takeTurns: boolean;
  compact?: boolean;
  open?: boolean;
  onToggle?(): void;
  showHint?: boolean;
}

function delayText(delay: number): string {
  return delay >= 10 ? Math.round(delay).toString() : delay.toFixed(1);
}

function conflictText(conflicts: number): string {
  const rounded = Math.round(conflicts);
  return `${rounded} ${rounded === 1 ? 'conflict' : 'conflicts'}`;
}

function CompactReport({
  flow,
  delay,
  conflicts,
}: Pick<MergeSignProps, 'flow' | 'delay' | 'conflicts'>) {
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

function StatCard({
  label,
  value,
  unit,
  warning = false,
}: {
  label: string;
  value: string;
  unit?: string;
  warning?: boolean;
}) {
  return (
    <div className="px-4 py-2">
      <p className="text-[0.6875rem] leading-tight font-semibold tracking-[0.12em] text-muted-foreground uppercase">
        {label}
      </p>
      <p
        className={cn(
          'font-display text-2xl leading-tight tabular-nums',
          warning && 'text-warning',
        )}
      >
        {value}
        {unit ? (
          <span className="ml-1.5 text-xs font-normal text-muted-foreground">{unit}</span>
        ) : null}
      </p>
    </div>
  );
}

export function MergeSign({
  flow,
  delay,
  conflicts,
  mergeAt,
  takeTurns,
  compact = false,
  open = false,
  onToggle,
  showHint = false,
}: MergeSignProps) {
  if (compact) {
    return <CompactReport flow={flow} delay={delay} conflicts={conflicts} />;
  }

  return (
    <div
      role="group"
      aria-label="Live road report"
      data-slot="zipper-sign"
      className="overflow-hidden rounded-lg border-2 border-warning/70 bg-surface/95 text-foreground shadow-lg backdrop-blur-md"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? 'zipper-report-desktop' : undefined}
        onClick={onToggle}
        className="flex min-h-11 w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left transition-colors hover:bg-foreground/5"
      >
        <TrafficCone className="size-4 shrink-0 text-warning" aria-hidden="true" />
        <span className="font-display text-[0.6875rem] font-semibold tracking-[0.16em] whitespace-nowrap uppercase">
          Road report
        </span>
        <span className="ml-auto flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
          <span>{Math.round(flow)} cars/min</span>
          <span aria-hidden="true">·</span>
          <span>{delayText(delay)} s</span>
          <span aria-hidden="true">·</span>
          <span className={conflicts > 0 ? 'text-warning' : undefined}>
            {conflictText(conflicts)}
          </span>
        </span>
        <span className="sr-only">{open ? 'Hide details' : 'Show details'}</span>
        {open ? (
          <ChevronUp className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : (
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
      </button>

      {open ? (
        <div id="zipper-report-desktop" className="border-t border-border/60">
          <p className="px-4 py-1.5 text-right text-xs whitespace-nowrap text-muted-foreground">
            {mergePointPhrase(mergeAt)} · {takeTurns ? 'Taking turns' : 'Free-for-all'}
          </p>
          <div className="grid grid-cols-3 divide-x divide-border/60 border-y border-border/60">
            <StatCard label="Flow" value={Math.round(flow).toString()} unit="cars/min" />
            <StatCard label="Delay" value={delayText(delay)} unit="s" />
            <StatCard
              label="Conflicts"
              value={Math.round(conflicts).toString()}
              warning={conflicts > 0}
            />
          </div>
          {showHint ? (
            <p className="px-4 py-1.5 text-xs text-muted-foreground">
              Drag the cones. Tap a car to wave it in.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
