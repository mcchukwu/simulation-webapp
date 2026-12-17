import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sparkline } from '../../../playground/Sparkline';
import { CHART_SAMPLES } from './readout';

function clampEnergy(value: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

export function EnergyTube({ energy, className }: { energy: number; className: string }) {
  const percent = Math.round(clampEnergy(energy) * 100);
  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden rounded-full border border-border/70 bg-[color-mix(in_oklch,var(--glass)_55%,transparent)] ${className}`}
    >
      <div
        className="absolute inset-x-0 bottom-0 rounded-full bg-primary shadow-[0_0_12px_color-mix(in_oklch,var(--accent)_45%,transparent)] transition-[height] duration-300"
        style={{ height: `${percent}%` }}
      />
    </div>
  );
}

export interface TankReadoutProps {
  frequency: number;
  energy: number;
  drops: number;
  history: readonly number[];
  onCollapse(): void;
}

function LiveDot() {
  return (
    <span className="relative flex size-2" aria-hidden="true">
      <span className="absolute inline-flex size-full rounded-full bg-primary opacity-60 motion-safe:animate-ping" />
      <span className="relative inline-flex size-2 rounded-full bg-primary" />
    </span>
  );
}

export function TankReadout({ frequency, energy, drops, history, onCollapse }: TankReadoutProps) {
  const percent = Math.round(clampEnergy(energy) * 100);

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          <LiveDot />
          Live tank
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

      <div className="flex items-center gap-3">
        <EnergyTube energy={energy} className="h-[128px] w-5 shrink-0" />
        <div className="grid flex-1 gap-2">
          <div>
            <p className="text-[0.625rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
              Wave energy
            </p>
            <p className="font-display text-4xl leading-none tracking-tight tabular-nums">
              {percent}
              <span className="ml-0.5 text-sm font-normal text-muted-foreground">%</span>
            </p>
          </div>
          <div>
            <p className="text-[0.625rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
              Frequency
            </p>
            <p className="font-display text-xl leading-tight tabular-nums">
              {frequency.toFixed(2)}
              <span className="ml-1 text-xs font-normal text-muted-foreground">Hz</span>
            </p>
          </div>
          <div>
            <p className="text-[0.625rem] leading-tight font-semibold tracking-[0.1em] text-muted-foreground uppercase">
              Drops
            </p>
            <p className="font-display text-xl leading-tight tabular-nums">{drops}</p>
          </div>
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

export function TankCompactGauge({ energy, frequency }: { energy: number; frequency: number }) {
  const percent = Math.round(clampEnergy(energy) * 100);
  return (
    <div
      role="group"
      aria-label="Live tank"
      className="glass pointer-events-none flex flex-col items-center gap-1.5 px-1.5 py-2 whitespace-nowrap"
    >
      <p className="text-[0.5625rem] leading-none font-semibold tracking-[0.12em] text-muted-foreground uppercase">
        Energy
      </p>
      <EnergyTube energy={energy} className="h-16 w-3" />
      <p className="font-display text-base leading-none tabular-nums">
        {percent}
        <span className="text-[0.625rem] font-normal text-muted-foreground">%</span>
      </p>
      <p className="text-[0.625rem] leading-none text-muted-foreground tabular-nums">
        {frequency.toFixed(1)} Hz
      </p>
    </div>
  );
}
