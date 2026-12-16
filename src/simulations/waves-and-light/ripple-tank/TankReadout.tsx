import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sparkline } from '../../../playground/Sparkline';
import { CHART_SAMPLES } from './readout';

export interface TankReadoutProps {
  frequency: number;
  energy: number;
  drops: number;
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

export function TankReadout({ frequency, energy, drops, history, onCollapse }: TankReadoutProps) {
  const percent = Math.round(energy * 100);

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-[0.6875rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          Live tank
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
          Wave energy
        </p>
        <p className="font-display text-5xl leading-none tracking-tight tabular-nums">
          {percent}
          <span className="ml-1.5 text-base font-normal tracking-normal text-muted-foreground">
            %
          </span>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-border/70 px-2.5 py-2">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            Frequency
          </p>
          <p className="font-display text-2xl leading-tight tabular-nums">
            {frequency.toFixed(2)}
            <span className="ml-1 text-xs font-normal text-muted-foreground">Hz</span>
          </p>
        </div>
        <div className="rounded-lg border border-border/70 px-2.5 py-2">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            Drops
          </p>
          <p className="font-display text-2xl leading-tight tabular-nums">{drops}</p>
        </div>
      </div>

      <Sparkline
        title="Energy history"
        windowLabel="last 6 s"
        values={history}
        sampleCount={CHART_SAMPLES}
        max={1}
        ariaLabel={`Wave energy over the last six seconds, now ${percent} percent`}
      />

      <p className="text-xs leading-snug text-muted-foreground">
        Click the water to drop a stone. Switch to Double slit to watch two waves interfere behind
        the wall.
      </p>
    </div>
  );
}
