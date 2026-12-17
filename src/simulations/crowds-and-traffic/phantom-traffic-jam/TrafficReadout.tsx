import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sparkline } from '../../../playground/Sparkline';
import { MAX_SPEED } from './model';
import { CHART_SAMPLES } from './readout';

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
  history: readonly number[];
  collapsed: boolean;
  onToggleCollapse(): void;
}

export function TrafficReadout({
  speed,
  slow,
  cars,
  history,
  collapsed,
  onToggleCollapse,
}: TrafficReadoutProps) {
  return (
    <div
      data-slot="traffic-readout"
      role="group"
      aria-label="Live traffic"
      className="flex items-center gap-4 whitespace-nowrap"
    >
      <div className="grid w-[276px] gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="grid gap-0.5">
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
          </div>
          {collapsed ? null : (
            <div className="flex gap-3">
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
        {collapsed ? null : (
          <>
            <SpeedBar speed={speed} />
            <p className="text-xs text-muted-foreground">
              Click a car to tap its brakes. Watch the slow cluster drift backwards.
            </p>
          </>
        )}
      </div>

      {collapsed ? null : (
        <div className="w-[170px] shrink-0">
          <Sparkline
            title="Speed history"
            windowLabel="last 6 s"
            values={history}
            sampleCount={CHART_SAMPLES}
            max={TOP_SPEED}
            ariaLabel={`Average speed over the last six seconds, now ${Math.round(speed)} kilometres per hour`}
          />
        </div>
      )}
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
