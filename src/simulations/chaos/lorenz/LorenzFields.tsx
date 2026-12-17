import { useId } from 'react';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ControlSpec, ParamValue, Preset } from '../../../engine/contract';
import { NumberSlider } from '../../../ui/NumberSlider';

interface SliderListProps {
  controls: readonly ControlSpec[];
  params: Readonly<Record<string, ParamValue>>;
  columns?: 1 | 2 | 3;
  onParam(id: string, value: ParamValue): void;
}

export function SliderList({ controls, params, columns = 1, onParam }: SliderListProps) {
  return (
    <div
      className={cn(
        'grid gap-2',
        columns === 2 && 'grid-cols-2 gap-x-4 gap-y-3',
        columns === 3 && 'grid-cols-2 gap-x-4 gap-y-3 xl:grid-cols-3',
      )}
    >
      {controls.map((control) => {
        if (control.kind !== 'range') return null;
        const current = params[control.id];
        return (
          <NumberSlider
            key={control.id}
            label={control.label}
            value={typeof current === 'number' ? current : control.default}
            min={control.min}
            max={control.max}
            step={control.step}
            unit={control.unit}
            onChange={(value) => onParam(control.id, value)}
          />
        );
      })}
    </div>
  );
}

interface PresetListProps {
  presets: readonly Preset[];
  onPreset(preset: Preset): void;
}

export function PresetList({ presets, onPreset }: PresetListProps) {
  const labelId = useId();
  if (presets.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p
        id={labelId}
        className="text-[0.625rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase"
      >
        Presets
      </p>
      <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-1.5">
        {presets.map((preset) => (
          <Button
            key={preset.id}
            type="button"
            variant="outline"
            size="xs"
            onClick={() => onPreset(preset)}
          >
            {preset.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

interface ActionRowProps {
  playing: boolean;
  compact?: boolean;
  onTogglePlay(): void;
  onReset(): void;
  onReseed(): void;
}

export function ActionRow({
  playing,
  compact = false,
  onTogglePlay,
  onReset,
  onReseed,
}: ActionRowProps) {
  return (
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
        data-sfx="reset"
        aria-label="Reset"
        onClick={onReset}
      >
        <RotateCcw />
      </Button>
      <span className="mx-0.5 h-6 w-px bg-border" aria-hidden="true" />
      <Button
        type="button"
        variant="default"
        size="sm"
        aria-label="New paths"
        className={compact ? 'min-w-11 px-2.5' : undefined}
        onClick={onReseed}
      >
        <Shuffle />
        <span className={compact ? 'hidden min-[390px]:inline' : undefined}>
          {compact ? 'New' : 'New paths'}
        </span>
      </Button>
    </>
  );
}
