import { useState, type RefObject } from 'react';
import { Hand, Pause, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SoundControl } from '../../../app/SoundControl';
import type { ControlSpec, Preset } from '../../../engine/contract';
import { MergeSettings, PresetRow } from './MergeFields';
import { MergeSign } from './MergeSign';

interface MobileMergeProps {
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  activePreset: string | null;
  flow: number;
  delay: number;
  conflicts: number;
  mergeAt: number;
  takeTurns: boolean;
  playing: boolean;
  stripRef: RefObject<HTMLElement | null>;
  onTogglePlay(): void;
  onReset(): void;
  onWave(): void;
  onFlow(value: number): void;
  onMergeAt(value: number): void;
  onTakeTurns(value: boolean): void;
  onPreset(preset: Preset): void;
}

export function MobileMerge({
  controls,
  presets,
  activePreset,
  flow,
  delay,
  conflicts,
  mergeAt,
  takeTurns,
  playing,
  stripRef,
  onTogglePlay,
  onReset,
  onWave,
  onFlow,
  onMergeAt,
  onTakeTurns,
  onPreset,
}: MobileMergeProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-3 sm:inset-x-6 sm:flex sm:justify-center">
      <section
        ref={stripRef}
        data-slot="mobile-controls"
        className="pointer-events-auto flex w-full max-w-md flex-col gap-2 rounded-lg border border-border bg-surface/95 p-2 shadow-lg backdrop-blur-md sm:w-auto sm:min-w-[320px]"
      >
        {settingsOpen ? (
          <div
            id="merge-settings-mobile"
            className="grid max-h-[46dvh] gap-3 overflow-y-auto border-b border-border/60 px-1 pb-2"
          >
            <MergeSettings
              controls={controls}
              flow={flow}
              mergeAt={mergeAt}
              takeTurns={takeTurns}
              onFlow={onFlow}
              onMergeAt={onMergeAt}
              onTakeTurns={onTakeTurns}
            />
            <PresetRow presets={presets} activeId={activePreset} onPreset={onPreset} />
          </div>
        ) : null}

        <div className="px-1">
          <MergeSign
            compact
            flow={flow}
            delay={delay}
            conflicts={conflicts}
            mergeAt={mergeAt}
            takeTurns={takeTurns}
          />
        </div>

        <div className="flex items-center gap-1">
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
            size="sm"
            aria-label="Wave one in"
            className="min-w-11 px-2.5"
            onClick={onWave}
          >
            <Hand />
            <span className="hidden min-[390px]:inline">Wave one in</span>
          </Button>
          <Button
            type="button"
            variant={settingsOpen ? 'secondary' : 'ghost'}
            size="icon"
            aria-label={settingsOpen ? 'Hide road settings' : 'Road settings'}
            aria-expanded={settingsOpen}
            aria-controls="merge-settings-mobile"
            onClick={() => setSettingsOpen((open) => !open)}
          >
            <SlidersHorizontal />
          </Button>
          <SoundControl className="ml-auto sm:hidden" />
        </div>
      </section>
    </div>
  );
}
