import { useState, type RefObject } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Hand,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ControlSpec, Preset } from '../../../engine/contract';
import { MergeSettings, PresetRow } from './MergeFields';
import { MergeSign } from './MergeSign';

interface DesktopMergeProps {
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  activePreset: string | null;
  flow: number;
  delay: number;
  conflicts: number;
  mergeAt: number;
  takeTurns: boolean;
  playing: boolean;
  signRef: RefObject<HTMLElement | null>;
  consoleRef: RefObject<HTMLElement | null>;
  onTogglePlay(): void;
  onReset(): void;
  onWave(): void;
  onFlow(value: number): void;
  onMergeAt(value: number): void;
  onTakeTurns(value: boolean): void;
  onPreset(preset: Preset): void;
}

export function DesktopMerge({
  controls,
  presets,
  activePreset,
  flow,
  delay,
  conflicts,
  mergeAt,
  takeTurns,
  playing,
  signRef,
  consoleRef,
  onTogglePlay,
  onReset,
  onWave,
  onFlow,
  onMergeAt,
  onTakeTurns,
  onPreset,
}: DesktopMergeProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--stage-bar-height,56px)_+_0.75rem)] flex justify-center px-6">
        <section ref={signRef} className="w-[440px] max-w-full">
          <MergeSign
            flow={flow}
            delay={delay}
            conflicts={conflicts}
            mergeAt={mergeAt}
            takeTurns={takeTurns}
            showHint
          />
        </section>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-6">
        <section
          ref={consoleRef}
          data-slot="zipper-console"
          className="pointer-events-auto flex max-w-[calc(100vw-3rem)] flex-col items-center gap-2"
        >
          {settingsOpen ? (
            <div
              id="merge-settings-desktop"
              className="w-[360px] max-w-full rounded-lg border border-border bg-surface/95 p-3 shadow-lg backdrop-blur-md"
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
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-lg border border-border bg-surface/95 p-1.5 shadow-lg backdrop-blur-md">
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
            <span className="mx-0.5 h-6 w-px bg-border" aria-hidden="true" />
            <Button
              type="button"
              variant="default"
              size="sm"
              aria-label="Wave one in"
              onClick={onWave}
            >
              <Hand />
              Wave one in
            </Button>
            <span className="mx-0.5 h-6 w-px bg-border" aria-hidden="true" />
            <PresetRow
              presets={presets}
              activeId={activePreset}
              onPreset={onPreset}
              className="px-1"
            />
            <span className="mx-0.5 h-6 w-px bg-border" aria-hidden="true" />
            <Button
              type="button"
              variant={settingsOpen ? 'secondary' : 'ghost'}
              size="sm"
              aria-expanded={settingsOpen}
              aria-controls="merge-settings-desktop"
              onClick={() => setSettingsOpen((open) => !open)}
            >
              <SlidersHorizontal />
              Settings
              {settingsOpen ? <ChevronDown /> : <ChevronUp />}
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}
