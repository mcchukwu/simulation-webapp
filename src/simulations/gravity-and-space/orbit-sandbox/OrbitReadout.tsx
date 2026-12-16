import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sparkline } from '../../../playground/Sparkline';
import type { OrbitStatus } from './model';
import { CHART_SAMPLES } from './readout';

export interface OrbitReadoutProps {
  altitude: number;
  speed: number;
  period: number;
  status: OrbitStatus;
  history: readonly number[];
  onCollapse?: () => void;
}

const STATUS_LABEL: Record<OrbitStatus, string> = {
  orbit: 'Orbit',
  escape: 'Escape',
  impact: 'Impact',
};

const SPEED_SCALE = 12;

function LiveDot() {
  return (
    <span className="relative flex size-2" aria-hidden="true">
      <span className="absolute inline-flex size-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
      <span className="relative inline-flex size-2 rounded-full bg-accent" />
    </span>
  );
}

export function OrbitReadout({
  altitude,
  speed,
  period,
  status,
  history,
  onCollapse,
}: OrbitReadoutProps) {
  const periodLabel =
    period > 0 ? Math.round(period).toString() : status === 'escape' ? 'Open' : 'n/a';

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-[0.6875rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          Live flight
        </p>
        <div className="flex items-center gap-1">
          <span className="flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            <LiveDot />
            {STATUS_LABEL[status]}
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
          Altitude
        </p>
        <p className="font-display text-5xl leading-none tracking-tight tabular-nums">
          {Math.round(altitude).toLocaleString('en-US')}
          <span className="ml-1.5 text-base font-normal tracking-normal text-muted-foreground">
            km
          </span>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-border/70 px-2.5 py-2">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            Speed
          </p>
          <p className="font-display text-2xl leading-tight tabular-nums">
            {speed.toFixed(2)}
            <span className="ml-1 text-xs font-normal text-muted-foreground">km/s</span>
          </p>
        </div>
        <div className="rounded-lg border border-border/70 px-2.5 py-2">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            Period
          </p>
          <p className="font-display text-2xl leading-tight tabular-nums">
            {periodLabel}
            {period > 0 ? (
              <span className="ml-1 text-xs font-normal text-muted-foreground">min</span>
            ) : null}
          </p>
        </div>
      </div>

      <Sparkline
        title="Speed history"
        windowLabel="last 6 s"
        values={history}
        sampleCount={CHART_SAMPLES}
        max={SPEED_SCALE}
        ariaLabel={`Speed over the last six seconds, now ${speed.toFixed(2)} kilometres per second`}
      />

      <p className="text-xs leading-snug text-muted-foreground">
        Drag from the cannon to aim and fire. Drag anywhere else to orbit the view.
      </p>
    </div>
  );
}
