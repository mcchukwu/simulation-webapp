import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sparkline } from '../../../playground/Sparkline';
import { MAX_SPEED } from './model';
import { CHART_SAMPLES } from './readout';

const TOP_SPEED = MAX_SPEED * 3.6;

export interface TrafficReadoutProps {
  speed: number;
  slow: number;
  cars: number;
  history: readonly number[];
  onCollapse?: () => void;
}

function LiveDot() {
  return (
    <span className="relative flex size-2" aria-hidden="true">
      <span className="absolute inline-flex size-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
      <span className="relative inline-flex size-2 rounded-full bg-accent" />
    </span>
  );
}

export function TrafficReadout({ speed, slow, cars, history, onCollapse }: TrafficReadoutProps) {
  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-[0.6875rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          Live traffic
        </p>
        <div className="flex items-center gap-1">
          <span className="flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            <LiveDot />
            Live
          </span>
          {onCollapse ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Hide data"
              onClick={onCollapse}
            >
              <ChevronLeft />
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-1">
        <p className="text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Average speed
        </p>
        <p className="font-display text-5xl leading-none tracking-tight tabular-nums">
          {Math.round(speed)}
          <span className="ml-1.5 text-base font-normal tracking-normal text-muted-foreground">
            km/h
          </span>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-border/70 px-2.5 py-2">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            Slow cars
          </p>
          <p
            className={
              slow > 0
                ? 'font-display text-2xl leading-tight text-warning tabular-nums'
                : 'font-display text-2xl leading-tight tabular-nums'
            }
          >
            {slow}
          </p>
        </div>
        <div className="rounded-lg border border-border/70 px-2.5 py-2">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            Cars on loop
          </p>
          <p className="font-display text-2xl leading-tight tabular-nums">{cars}</p>
        </div>
      </div>

      <Sparkline
        title="Speed history"
        windowLabel="last 6 s"
        values={history}
        sampleCount={CHART_SAMPLES}
        max={TOP_SPEED}
        ariaLabel={`Average speed over the last six seconds, now ${Math.round(speed)} kilometres per hour`}
      />

      <p className="text-xs leading-snug text-muted-foreground">
        Click a car to tap its brakes. Watch the slow cluster drift backwards.
      </p>
    </div>
  );
}
