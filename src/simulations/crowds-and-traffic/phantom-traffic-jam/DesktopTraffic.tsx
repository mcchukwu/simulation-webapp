import { useState, type RefObject } from 'react';
import { ChevronRight, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ControlSpec, ParamValue, Preset } from '../../../engine/contract';
import { ActionRow, PresetList, SliderList } from './TrafficControls';
import { TrafficReadout } from './TrafficReadout';

interface DesktopTrafficProps {
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  params: Readonly<Record<string, ParamValue>>;
  speed: number;
  slow: number;
  cars: number;
  history: readonly number[];
  playing: boolean;
  dashRef: RefObject<HTMLElement | null>;
  rulesRef: RefObject<HTMLElement | null>;
  onTogglePlay(): void;
  onReset(): void;
  onBrake(): void;
  onParam(id: string, value: ParamValue): void;
  onPreset(preset: Preset): void;
}

export function DesktopTraffic({
  controls,
  presets,
  params,
  speed,
  slow,
  cars,
  history,
  playing,
  dashRef,
  rulesRef,
  onTogglePlay,
  onReset,
  onBrake,
  onParam,
  onPreset,
}: DesktopTrafficProps) {
  const [dataCollapsed, setDataCollapsed] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <>
      <div className="pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_4.5rem)] right-6">
        <section
          ref={rulesRef}
          data-slot="traffic-rules"
          data-open={rulesOpen}
          className="pointer-events-auto flex flex-col items-end"
        >
          {rulesOpen ? (
            <div id="traffic-rules-desktop" className="glass flex w-[320px] flex-col gap-3 p-2">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-[0.6875rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  Road rules
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Hide controls"
                  onClick={() => setRulesOpen(false)}
                >
                  <ChevronRight />
                </Button>
              </div>
              <SliderList controls={controls} params={params} onParam={onParam} />
              <PresetList presets={presets} onPreset={onPreset} />
            </div>
          ) : (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-expanded={false}
              aria-controls="traffic-rules-desktop"
              onClick={() => setRulesOpen(true)}
            >
              <SlidersHorizontal />
              Road rules
            </Button>
          )}
        </section>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-6">
        <section
          ref={dashRef}
          data-slot="traffic-dash"
          className="glass pointer-events-auto flex max-w-[calc(100vw-3rem)] flex-wrap items-center justify-center gap-2 p-2"
        >
          <ActionRow
            playing={playing}
            onTogglePlay={onTogglePlay}
            onReset={onReset}
            onBrake={onBrake}
          />
          <span className="mx-0.5 h-8 w-px bg-border" aria-hidden="true" />
          <TrafficReadout
            speed={speed}
            slow={slow}
            cars={cars}
            history={history}
            collapsed={dataCollapsed}
            onToggleCollapse={() => setDataCollapsed((value) => !value)}
          />
        </section>
      </div>
    </>
  );
}
