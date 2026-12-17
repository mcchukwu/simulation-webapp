import { useState, type RefObject } from 'react';
import { ChevronDown, ChevronLeft, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ControlSpec, ParamValue, Preset } from '../../../engine/contract';
import type { OrbitStatus } from './model';
import { ActionRow, PresetList, SliderList } from './OrbitFields';
import { OrbitReadout } from './OrbitReadout';

interface DesktopOrbitProps {
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  params: Readonly<Record<string, ParamValue>>;
  altitude: number;
  speed: number;
  period: number;
  status: OrbitStatus;
  history: readonly number[];
  playing: boolean;
  missionRef: RefObject<HTMLElement | null>;
  railRef: RefObject<HTMLElement | null>;
  onTogglePlay(): void;
  onReset(): void;
  onLaunch(): void;
  onParam(id: string, value: ParamValue): void;
  onPreset(preset: Preset): void;
}

export function DesktopOrbit({
  controls,
  presets,
  params,
  altitude,
  speed,
  period,
  status,
  history,
  playing,
  missionRef,
  railRef,
  onTogglePlay,
  onReset,
  onLaunch,
  onParam,
  onPreset,
}: DesktopOrbitProps) {
  const [dataCollapsed, setDataCollapsed] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);

  return (
    <>
      <div className="pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_4.5rem)] left-6">
        <section
          ref={missionRef}
          data-slot="orbit-mission"
          className={
            dataCollapsed
              ? 'glass pointer-events-auto p-1'
              : 'glass pointer-events-auto w-[204px] p-3'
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
            <OrbitReadout
              altitude={altitude}
              speed={speed}
              period={period}
              status={status}
              history={history}
              onCollapse={() => setDataCollapsed(true)}
            />
          )}
        </section>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-6">
        <section
          ref={railRef}
          data-slot="orbit-rail"
          className="pointer-events-auto flex max-w-[calc(100vw-3rem)] flex-col items-center gap-2"
        >
          {controlsCollapsed ? (
            <div className="glass flex items-center gap-2 p-1.5">
              <ActionRow
                playing={playing}
                onTogglePlay={onTogglePlay}
                onReset={onReset}
                onLaunch={onLaunch}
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
            <div className="glass flex w-[min(820px,calc(100vw-3rem))] flex-col gap-2 p-2">
              <div className="flex flex-wrap items-center gap-2">
                <ActionRow
                  playing={playing}
                  onTogglePlay={onTogglePlay}
                  onReset={onReset}
                  onLaunch={onLaunch}
                />
                <span className="mx-0.5 h-8 w-px bg-border" aria-hidden="true" />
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
              <SliderList controls={controls} params={params} columns={2} onParam={onParam} />
            </div>
          )}
        </section>
      </div>
    </>
  );
}
