import { ChevronRight } from 'lucide-react';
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
  onCollapse(): void;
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
      <span className="absolute inline-flex size-full rounded-full bg-primary opacity-60 motion-safe:animate-ping" />
      <span className="relative inline-flex size-2 rounded-full bg-primary" />
    </span>
  );
}

function periodText(period: number, status: OrbitStatus): string {
  return period > 0 ? Math.round(period).toString() : status === 'escape' ? 'Open' : 'n/a';
}

export function OrbitReadout({
  altitude,
  speed,
  period,
  status,
  history,
  onCollapse,
}: OrbitReadoutProps) {
  const periodLabel = periodText(period, status);

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[0.625rem] font-semibold tracking-[0.14em] whitespace-nowrap text-muted-foreground uppercase">
          <LiveDot />
          Live flight
        </p>
        <div className="flex items-center gap-1">
          <span className="text-[0.625rem] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            {STATUS_LABEL[status]}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Hide data"
            onClick={onCollapse}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <div className="grid gap-0.5">
        <p className="text-[0.625rem] leading-none font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Altitude
        </p>
        <p className="font-display text-3xl leading-none tracking-tight tabular-nums">
          {Math.round(altitude).toLocaleString('en-US')}
          <span className="ml-1 text-sm font-normal tracking-normal text-muted-foreground">km</span>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-border/70 px-2 py-1.5">
          <p className="text-[0.625rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            Speed
          </p>
          <p className="font-display text-lg leading-tight tabular-nums">
            {speed.toFixed(2)}
            <span className="ml-1 text-[0.625rem] font-normal text-muted-foreground">km/s</span>
          </p>
        </div>
        <div className="rounded-lg border border-border/70 px-2 py-1.5">
          <p className="text-[0.625rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            Period
          </p>
          <p className="font-display text-lg leading-tight tabular-nums">
            {periodLabel}
            {period > 0 ? (
              <span className="ml-1 text-[0.625rem] font-normal text-muted-foreground">min</span>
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

export function OrbitCompactReadout({
  altitude,
  speed,
  status,
}: {
  altitude: number;
  speed: number;
  status: OrbitStatus;
}) {
  return (
    <div role="group" aria-label="Live flight" className="grid gap-1 whitespace-nowrap">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-[0.625rem] leading-none font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          <LiveDot />
          Flight
        </p>
        <p className="text-[0.625rem] leading-none font-semibold tracking-[0.1em] text-muted-foreground uppercase">
          {STATUS_LABEL[status]}
        </p>
      </div>
      <p className="font-display text-2xl leading-none tabular-nums">
        {Math.round(altitude).toLocaleString('en-US')}
        <span className="ml-1 text-[0.6875rem] font-normal text-muted-foreground">km</span>
      </p>
      <p className="text-xs leading-none text-muted-foreground tabular-nums">
        {speed.toFixed(2)} km/s
      </p>
    </div>
  );
}
