import { useState, type RefObject } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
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
  telemetryRef: RefObject<HTMLElement | null>;
  panelRef: RefObject<HTMLElement | null>;
  transportRef: RefObject<HTMLDivElement | null>;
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
  telemetryRef,
  panelRef,
  transportRef,
  onTogglePlay,
  onReset,
  onReseed,
  onParam,
  onPreset,
}: DesktopLorenzProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [dataCollapsed, setDataCollapsed] = useState(false);

  return (
    <>
      <div className="pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_4.5rem)] bottom-4 left-6">
        <section
          ref={telemetryRef}
          data-slot="lorenz-telemetry"
          className={
            dataCollapsed
              ? 'glass pointer-events-auto p-1'
              : 'glass pointer-events-auto h-fit max-h-full w-[248px] overflow-y-auto p-3'
          }
        >
          {dataCollapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Show data"
              onClick={() => setDataCollapsed(false)}
            >
              <ChevronRight />
            </Button>
          ) : (
            <LorenzReadout
              spread={spread}
              flow={flow}
              regime={regime}
              history={history}
              onCollapse={() => setDataCollapsed(true)}
            />
          )}
        </section>
      </div>

      <div className="pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_4.5rem)] right-6 bottom-4">
        <section
          ref={panelRef}
          data-slot="parameter-dock"
          className={
            collapsed
              ? 'glass pointer-events-auto p-1'
              : 'glass pointer-events-auto flex h-fit max-h-full w-[320px] flex-col gap-3 overflow-y-auto p-2'
          }
        >
          {collapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Show controls"
              onClick={() => setCollapsed(false)}
            >
              <ChevronLeft />
            </Button>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-[0.6875rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  Controls
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Hide controls"
                  onClick={() => setCollapsed(true)}
                >
                  <ChevronRight />
                </Button>
              </div>
              <SliderList controls={controls} params={params} onParam={onParam} />
              <PresetList presets={presets} onPreset={onPreset} />
            </>
          )}
        </section>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
        <div
          ref={transportRef}
          data-slot="lorenz-transport"
          className="glass pointer-events-auto flex items-center gap-2 p-1.5"
        >
          <ActionRow
            playing={playing}
            onTogglePlay={onTogglePlay}
            onReset={onReset}
            onReseed={onReseed}
          />
        </div>
      </div>
    </>
  );
}
