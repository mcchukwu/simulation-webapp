import { useState, type RefObject } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ControlSpec, ParamValue, Preset } from '../../../engine/contract';
import { ControlFields, PresetList } from './FlockFields';
import { FlockReadout } from './FlockReadout';

interface DesktopFlockProps {
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  params: Readonly<Record<string, ParamValue>>;
  order: number;
  spread: number;
  birds: number;
  history: readonly number[];
  playing: boolean;
  rulesRef: RefObject<HTMLElement | null>;
  compassRef: RefObject<HTMLElement | null>;
  onTogglePlay(): void;
  onReset(): void;
  onStartle(): void;
  onParam(id: string, value: ParamValue): void;
  onPreset(preset: Preset): void;
}

export function DesktopFlock({
  controls,
  presets,
  params,
  order,
  spread,
  birds,
  history,
  playing,
  rulesRef,
  compassRef,
  onTogglePlay,
  onReset,
  onStartle,
  onParam,
  onPreset,
}: DesktopFlockProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [dataCollapsed, setDataCollapsed] = useState(false);

  return (
    <>
      <div className="pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_4.5rem)] bottom-4 left-6">
        <section
          ref={rulesRef}
          data-slot="flock-rules"
          className={
            collapsed
              ? 'glass pointer-events-auto p-1'
              : 'glass pointer-events-auto flex h-fit max-h-full w-[320px] flex-col gap-1.5 overflow-y-auto p-2'
          }
        >
          {collapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Show rules"
              onClick={() => setCollapsed(false)}
            >
              <ChevronRight />
            </Button>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-[0.6875rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  Flock rules
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Hide rules"
                  onClick={() => setCollapsed(true)}
                >
                  <ChevronLeft />
                </Button>
              </div>
              <ControlFields controls={controls} params={params} onParam={onParam} />
              <PresetList presets={presets} onPreset={onPreset} />
              <p className="text-xs leading-snug text-muted-foreground">
                Press Startle to scatter the flock.
              </p>
            </>
          )}
        </section>
      </div>

      <div className="pointer-events-none absolute top-[calc(var(--stage-bar-height,56px)_+_4.5rem)] right-6">
        <section
          ref={compassRef}
          data-slot="flock-compass"
          className={
            dataCollapsed
              ? 'glass pointer-events-auto flex flex-col gap-1 p-1'
              : 'glass pointer-events-auto w-[248px] p-3'
          }
        >
          {dataCollapsed ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="icon-lg"
                aria-label={playing ? 'Pause' : 'Play'}
                onClick={onTogglePlay}
              >
                {playing ? <Pause /> : <Play />}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Reset"
                data-sfx="reset"
                onClick={onReset}
              >
                <RotateCcw />
              </Button>
              <Button
                type="button"
                variant="default"
                size="icon-lg"
                aria-label="Startle"
                onClick={onStartle}
              >
                <Zap />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Show data"
                onClick={() => setDataCollapsed(false)}
              >
                <ChevronLeft />
              </Button>
            </>
          ) : (
            <FlockReadout
              order={order}
              spread={spread}
              birds={birds}
              history={history}
              playing={playing}
              onTogglePlay={onTogglePlay}
              onReset={onReset}
              onStartle={onStartle}
              onCollapse={() => setDataCollapsed(true)}
            />
          )}
        </section>
      </div>
    </>
  );
}
