import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MAX_SPEED } from './model';

const TOP_SPEED = MAX_SPEED * 3.6;

function LiveDot() {
  return (
    <span className="relative flex size-2" aria-hidden="true">
      <span className="absolute inline-flex size-full rounded-full bg-primary opacity-60 motion-safe:animate-ping" />
      <span className="relative inline-flex size-2 rounded-full bg-primary" />
    </span>
  );
}

export function SpeedBar({ speed }: { speed: number }) {
  const ratio = Math.max(0, Math.min(1, speed / TOP_SPEED));
  const percent = Math.round(ratio * 100);
  return (
    <div
      role="img"
      aria-label={`Average speed ${Math.round(speed)} of ${Math.round(TOP_SPEED)} kilometres per hour`}
      className="relative h-2 overflow-hidden rounded-full border border-border/60 bg-[color-mix(in_oklch,var(--glass)_55%,transparent)]"
    >
      <div
        className="h-full rounded-full bg-[linear-gradient(90deg,var(--accent),var(--glow-warm))]"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

export interface TrafficReadoutProps {
  speed: number;
  slow: number;
  cars: number;
  collapsed: boolean;
  onToggleCollapse(): void;
}

export function TrafficReadout({
  speed,
  slow,
  cars,
  collapsed,
  onToggleCollapse,
}: TrafficReadoutProps) {
  return (
    <div
      data-slot="traffic-readout"
      role="group"
      aria-label="Live traffic"
      className="flex items-center gap-3 whitespace-nowrap"
    >
      <div className="grid w-[176px] gap-1.5">
        <p className="flex items-center gap-1.5 text-[0.625rem] leading-none font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          <LiveDot />
          Live traffic
        </p>
        <p className="font-display text-3xl leading-none tracking-tight tabular-nums">
          {Math.round(speed)}
          <span className="ml-1 text-xs font-normal tracking-normal text-muted-foreground">
            km/h
          </span>
        </p>
        {collapsed ? null : <SpeedBar speed={speed} />}
      </div>
      {collapsed ? null : (
        <div className="flex items-center gap-3 border-l border-border/60 pl-3">
          <div className="text-right">
            <p className="text-[0.625rem] leading-none font-semibold tracking-[0.1em] text-muted-foreground uppercase">
              Slow
            </p>
            <p
              className={`font-display text-xl leading-tight tabular-nums ${slow > 0 ? 'text-warning' : ''}`}
            >
              {slow}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[0.625rem] leading-none font-semibold tracking-[0.1em] text-muted-foreground uppercase">
              Cars
            </p>
            <p className="font-display text-xl leading-tight tabular-nums">{cars}</p>
          </div>
        </div>
      )}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={collapsed ? 'Show data' : 'Hide data'}
        onClick={onToggleCollapse}
      >
        {collapsed ? <ChevronUp /> : <ChevronDown />}
      </Button>
    </div>
  );
}

export function TrafficSpeedBoard({ speed, slow }: { speed: number; slow: number }) {
  return (
    <div role="group" aria-label="Live traffic" className="grid gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-[0.625rem] leading-none font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          <LiveDot />
          Speed
        </p>
        <p className="text-[0.625rem] leading-none font-semibold tracking-[0.1em] text-muted-foreground uppercase">
          Slow{' '}
          <span
            className={
              slow > 0
                ? 'text-sm font-semibold text-warning'
                : 'text-sm font-semibold text-foreground'
            }
          >
            {slow}
          </span>
        </p>
      </div>
      <p className="font-display text-2xl leading-none tabular-nums">
        {Math.round(speed)}
        <span className="ml-1 text-[0.6875rem] font-normal text-muted-foreground">km/h</span>
      </p>
      <SpeedBar speed={speed} />
    </div>
  );
}
