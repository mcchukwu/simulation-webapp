import { useId } from 'react';
import { Droplet, Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { ControlSpec, ParamValue, Preset } from '../../../engine/contract';
import { BarrierField, SliderFields, SourceField } from './TankFields';

export function ControlFields({
  controls,
  params,
  onParam,
}: {
  controls: readonly ControlSpec[];
  params: Readonly<Record<string, ParamValue>>;
  onParam(id: string, value: ParamValue): void;
}) {
  const baseId = useId();
  return (
    <div className="grid gap-3">
      <SliderFields controls={controls} params={params} onParam={onParam} />
      {controls.map((control) => {
        const current = params[control.id];
        if (control.id === 'source') {
          return (
            <SourceField key={control.id} controls={controls} params={params} onParam={onParam} />
          );
        }
        if (control.id === 'barrier') {
          return (
            <BarrierField key={control.id} controls={controls} params={params} onParam={onParam} />
          );
        }
        if (control.kind !== 'toggle' && control.kind !== 'choice') return null;
        const id = `${baseId}-${control.id}`;
        if (control.kind === 'toggle') {
          return (
            <div key={control.id} className="flex min-h-11 items-center justify-between gap-3">
              <label className="text-sm font-semibold" htmlFor={id}>
                {control.label}
              </label>
              <Switch
                id={id}
                checked={typeof current === 'boolean' ? current : control.default}
                onCheckedChange={(next) => onParam(control.id, next)}
              />
            </div>
          );
        }
        const selected = typeof current === 'string' ? current : control.default;
        const labelId = `${baseId}-${control.id}`;
        return (
          <div key={control.id} className="grid gap-2">
            <p id={labelId} className="text-sm font-semibold">
              {control.label}
            </p>
            <div role="group" aria-labelledby={labelId} className="grid grid-cols-2 gap-1.5">
              {control.options.map((option) => {
                const active = option.value === selected;
                return (
                  <Button
                    key={option.value}
                    type="button"
                    size="sm"
                    variant={active ? 'secondary' : 'outline'}
                    aria-pressed={active}
                    className={cn(
                      active &&
                        'border-primary/45 bg-[color-mix(in_oklch,var(--accent)_12%,var(--glass))] font-semibold text-primary',
                    )}
                    onClick={() => onParam(control.id, option.value)}
                  >
                    {option.label}
                  </Button>
                );
              })}
            </div>
          </div>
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
  onDrop(): void;
}

export function ActionRow({
  playing,
  compact = false,
  onTogglePlay,
  onReset,
  onDrop,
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
        aria-label="Drop stone"
        className={compact ? 'min-w-11 px-2.5' : undefined}
        onClick={onDrop}
      >
        <Droplet />
        <span className={compact ? 'hidden min-[390px]:inline' : undefined}>
          {compact ? 'Drop' : 'Drop stone'}
        </span>
      </Button>
    </>
  );
}
