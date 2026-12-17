import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sparkline } from '../../../playground/Sparkline';
import { ActionRow } from './FlockFields';
import { OrderDial } from './OrderDial';
import { CHART_SAMPLES } from './readout';

export interface FlockReadoutProps {
  order: number;
  spread: number;
  birds: number;
  history: readonly number[];
  playing: boolean;
  onTogglePlay(): void;
  onReset(): void;
  onStartle(): void;
  onCollapse(): void;
}

function LiveDot() {
  return (
    <span className="relative flex size-2" aria-hidden="true">
      <span className="absolute inline-flex size-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
      <span className="relative inline-flex size-2 rounded-full bg-accent" />
    </span>
  );
}

export function FlockReadout({
  order,
  spread,
  birds,
  history,
  playing,
  onTogglePlay,
  onReset,
  onStartle,
  onCollapse,
}: FlockReadoutProps) {
  const percent = Math.round(order * 100);

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          <LiveDot />
          Live flock
        </p>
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

      <OrderDial order={order} />

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-border/70 px-2.5 py-2">
          <p className="text-[0.625rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            Spread
          </p>
          <p className="font-display text-2xl leading-tight tabular-nums">
            {spread.toFixed(1)}
            <span className="ml-1 text-xs font-normal text-muted-foreground">u</span>
          </p>
        </div>
        <div className="rounded-lg border border-border/70 px-2.5 py-2">
          <p className="text-[0.625rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            Birds
          </p>
          <p className="font-display text-2xl leading-tight tabular-nums">{birds}</p>
        </div>
      </div>

      <Sparkline
        title="Order history"
        windowLabel="last 6 s"
        values={history}
        sampleCount={CHART_SAMPLES}
        max={1}
        ariaLabel={`Flock order over the last six seconds, now ${percent} percent`}
      />

      <p className="text-xs leading-snug text-muted-foreground">
        Move the pointer to scare or feed the flock. Drag to orbit, or use two fingers on touch.
      </p>

      <div className="flex items-center justify-between gap-2">
        <ActionRow
          playing={playing}
          compact
          onTogglePlay={onTogglePlay}
          onReset={onReset}
          onStartle={onStartle}
        />
      </div>
    </div>
  );
}
