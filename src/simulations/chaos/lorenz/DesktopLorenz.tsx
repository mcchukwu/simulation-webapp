import { useState, type RefObject } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ControlSpec, ParamValue, Preset } from '../../../engine/contract';
import { ActionRow, PresetList, SliderList } from './LorenzFields';
import { LorenzReadout } from './LorenzReadout';
import type { LorenzRegime } from './model';

interface DesktopLorenzProps {
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  params: Readonly<Record<string, ParamValue>>;
  spread: number;
  flow: number;
  regime: LorenzRegime;
  history: readonly number[];
  playing: boolean;
  stripRef: RefObject<HTMLElement | null>;
  onTogglePlay(): void;
  onReset(): void;
  onReseed(): void;
  onParam(id: string, value: ParamValue): void;
  onPreset(preset: Preset): void;
}

export function DesktopLorenz({
  controls,
  presets,
  params,
  spread,
  flow,
  regime,
  history,
  playing,
  stripRef,
  onTogglePlay,
  onReset,
  onReseed,
  onParam,
  onPreset,
}: DesktopLorenzProps) {
  const [tuneOpen, setTuneOpen] = useState(false);
  const [dataCollapsed, setDataCollapsed] = useState(false);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-6">
      <section
        ref={stripRef}
        data-slot="lorenz-strip"
        className="pointer-events-auto flex max-w-[calc(100vw-3rem)] flex-col items-center gap-2"
      >
        {tuneOpen ? (
          <div
            id="lorenz-tune-desktop"
            data-slot="lorenz-tune"
            className="w-[min(1180px,calc(100vw-3rem))] rounded-lg border border-border bg-surface/95 p-3 shadow-lg backdrop-blur-md"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <PresetList presets={presets} onPreset={onPreset} />
              <p className="text-xs text-muted-foreground">
                Change rho past the threshold to settle the flow or stir chaos.
              </p>
            </div>
            <SliderList controls={controls} params={params} columns={3} onParam={onParam} />
          </div>
        ) : null}

        <div className="glass flex max-w-full flex-wrap items-center justify-center gap-2 px-2 py-1.5">
          <ActionRow
            playing={playing}
            onTogglePlay={onTogglePlay}
            onReset={onReset}
            onReseed={onReseed}
          />
          <span className="mx-1 h-8 w-px bg-border" aria-hidden="true" />
          <LorenzReadout
            spread={spread}
            flow={flow}
            regime={regime}
            history={history}
            collapsed={dataCollapsed}
            onToggle={() => setDataCollapsed((value) => !value)}
          />
          <span className="mx-1 h-8 w-px bg-border" aria-hidden="true" />
          <Button
            type="button"
            variant={tuneOpen ? 'secondary' : 'ghost'}
            size="sm"
            aria-expanded={tuneOpen}
            aria-controls="lorenz-tune-desktop"
            onClick={() => setTuneOpen((open) => !open)}
          >
            <SlidersHorizontal />
            Tune
            {tuneOpen ? <ChevronDown /> : <ChevronUp />}
          </Button>
        </div>
      </section>
    </div>
  );
}
