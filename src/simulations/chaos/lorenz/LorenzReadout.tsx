import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sparkline } from '../../../playground/Sparkline';
import type { LorenzRegime } from './model';
import { CHART_SAMPLES, SPREAD_SCALE } from './readout';

export interface LorenzReadoutProps {
  spread: number;
  flow: number;
  regime: LorenzRegime;
  history: readonly number[];
  collapsed?: boolean;
  onToggle?(): void;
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

export function LorenzReadout({
  spread,
  flow,
  regime,
  history,
  collapsed = false,
  onToggle,
}: LorenzReadoutProps) {
  return (
    <div
      data-slot="lorenz-readout"
      className="flex items-center gap-4 whitespace-nowrap"
      aria-label="Live flow"
      role="group"
    >
      <div className="grid gap-0.5">
        <p className="flex items-center gap-1.5 text-[0.625rem] leading-none font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          <LiveDot />
          Live flow
        </p>
        <p className="font-display text-3xl leading-none tracking-tight tabular-nums">
          {spread.toFixed(1)}
          <span className="ml-1 text-sm font-normal tracking-normal text-muted-foreground">u</span>
        </p>
      </div>

      {collapsed ? (
        <div className="flex items-center gap-2">
          <p className={`font-display text-lg leading-none ${REGIME_TONE[regime]}`}>
            {REGIME_LABEL[regime]}
          </p>
          {onToggle ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Show data"
              onClick={onToggle}
            >
              <ChevronUp />
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="grid gap-0.5">
            <p className="text-[0.625rem] leading-none font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Regime
            </p>
            <p className={`font-display text-lg leading-none ${REGIME_TONE[regime]}`}>
              {REGIME_LABEL[regime]}
            </p>
          </div>
          <div className="grid gap-0.5">
            <p className="text-[0.625rem] leading-none font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Flow speed
            </p>
            <p className="font-display text-lg leading-none tabular-nums">
              {Math.round(flow)}
              <span className="ml-1 text-xs font-normal text-muted-foreground">u/s</span>
            </p>
          </div>
          <div className="w-[176px] shrink-0">
            <Sparkline
              title="Spread history"
              windowLabel="last 6 s"
              values={history}
              sampleCount={CHART_SAMPLES}
              max={SPREAD_SCALE}
              ariaLabel={`Trajectory spread over the last six seconds, now ${spread.toFixed(1)} units`}
            />
          </div>
          {onToggle ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Hide data"
              onClick={onToggle}
            >
              <ChevronDown />
            </Button>
          ) : null}
        </>
      )}
    </div>
  );
}
