import { useState, type RefObject } from 'react';
import { ChevronDown, ChevronLeft, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ControlSpec, ParamValue, Preset } from '../../../engine/contract';
import { ActionRow, PresetList } from './TankControls';
import { BarrierField, SliderFields, SourceField } from './TankFields';
import { TankReadout } from './TankReadout';

interface DesktopTankProps {
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  params: Readonly<Record<string, ParamValue>>;
  frequency: number;
  energy: number;
  drops: number;
  history: readonly number[];
  playing: boolean;
  benchRef: RefObject<HTMLElement | null>;
  gaugeRef: RefObject<HTMLElement | null>;
  onTogglePlay(): void;
  onReset(): void;
  onDrop(): void;
  onParam(id: string, value: ParamValue): void;
  onPreset(preset: Preset): void;
}

export function DesktopTank({
  controls,
  presets,
  params,
  frequency,
  energy,
  drops,
  history,
  playing,
  benchRef,
  gaugeRef,
  onTogglePlay,
  onReset,
  onDrop,
  onParam,
  onPreset,
}: DesktopTankProps) {
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [dataCollapsed, setDataCollapsed] = useState(false);

  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-6">
        <section
          ref={benchRef}
          data-slot="tank-bench"
          className="pointer-events-auto flex max-w-[calc(100vw-3rem)] flex-col items-center gap-2"
        >
          {controlsCollapsed ? (
            <div className="glass flex items-center gap-2 p-1.5">
              <ActionRow
                playing={playing}
                onTogglePlay={onTogglePlay}
                onReset={onReset}
                onDrop={onDrop}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Show controls"
                onClick={() => setControlsCollapsed(false)}
              >
                <ChevronUp />
              </Button>
            </div>
          ) : (
            <div className="glass flex w-[min(1040px,calc(100vw-3rem))] flex-col gap-2 p-2">
              <div className="flex flex-wrap items-center gap-2">
                <ActionRow
                  playing={playing}
                  onTogglePlay={onTogglePlay}
                  onReset={onReset}
                  onDrop={onDrop}
                />
                <span className="mx-0.5 h-8 w-px bg-border" aria-hidden="true" />
                <SourceField controls={controls} params={params} onParam={onParam} />
                <BarrierField controls={controls} params={params} onParam={onParam} />
                <PresetList presets={presets} onPreset={onPreset} />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="ml-auto"
                  aria-label="Hide controls"
                  onClick={() => setControlsCollapsed(true)}
                >
                  <ChevronDown />
                </Button>
              </div>
              <SliderFields controls={controls} params={params} columns={3} onParam={onParam} />
            </div>
          )}
        </section>
      </div>

      <div className="pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_4.5rem)] right-6">
        <section
          ref={gaugeRef}
          data-slot="tank-gauge"
          className={
            dataCollapsed
              ? 'glass pointer-events-auto p-1'
              : 'glass pointer-events-auto w-[196px] p-3'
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
              <ChevronLeft />
            </Button>
          ) : (
            <TankReadout
              frequency={frequency}
              energy={energy}
              drops={drops}
              history={history}
              onCollapse={() => setDataCollapsed(true)}
            />
          )}
        </section>
      </div>
    </>
  );
}
