import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sparkline } from '../../../playground/Sparkline';
import type { LorenzRegime } from './model';
import { CHART_SAMPLES, SPREAD_SCALE } from './readout';

export interface LorenzReadoutProps {
  spread: number;
  flow: number;
  regime: LorenzRegime;
  history: readonly number[];
  onCollapse?: () => void;
}

const REGIME_LABEL: Record<LorenzRegime, string> = {
  origin: 'Origin',
  settling: 'Settling',
  chaos: 'Chaos',
};

const REGIME_TONE: Record<LorenzRegime, string> = {
  origin: 'text-muted-foreground',
  settling: 'text-success',
  chaos: 'text-warning',
};

function LiveDot() {
  return (
    <span className="relative flex size-2" aria-hidden="true">
      <span className="absolute inline-flex size-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
      <span className="relative inline-flex size-2 rounded-full bg-accent" />
    </span>
  );
}

export function LorenzReadout({ spread, flow, regime, history, onCollapse }: LorenzReadoutProps) {
  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-[0.6875rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          Live flow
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
          Spread
        </p>
        <p className="font-display text-5xl leading-none tracking-tight tabular-nums">
          {spread.toFixed(1)}
          <span className="ml-1.5 text-base font-normal tracking-normal text-muted-foreground">
            u
          </span>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-border/70 px-2.5 py-2">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            Regime
          </p>
          <p className={`font-display text-2xl leading-tight ${REGIME_TONE[regime]}`}>
            {REGIME_LABEL[regime]}
          </p>
        </div>
        <div className="rounded-lg border border-border/70 px-2.5 py-2">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            Flow speed
          </p>
          <p className="font-display text-2xl leading-tight tabular-nums">
            {Math.round(flow)}
            <span className="ml-1 text-xs font-normal text-muted-foreground">u/s</span>
          </p>
        </div>
      </div>

      <Sparkline
        title="Spread history"
        windowLabel="last 6 s"
        values={history}
        sampleCount={CHART_SAMPLES}
        max={SPREAD_SCALE}
        ariaLabel={`Trajectory spread over the last six seconds, now ${spread.toFixed(1)} units`}
      />

      <p className="text-xs leading-snug text-muted-foreground">
        Drag to orbit. Change rho past the threshold to settle the flow or stir chaos.
      </p>
    </div>
  );
}
