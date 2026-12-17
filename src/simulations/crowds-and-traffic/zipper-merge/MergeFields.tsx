import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import type { ControlSpec, Preset } from '../../../engine/contract';
import { NumberSlider } from '../../../ui/NumberSlider';
import { cn } from '@/lib/utils';

interface PresetRowProps {
  presets: readonly Preset[];
  activeId: string | null;
  onPreset(preset: Preset): void;
  className?: string;
}

export function PresetRow({ presets, activeId, onPreset, className }: PresetRowProps) {
  const labelId = useId();
  if (presets.length === 0) return null;
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <span
        id={labelId}
        className="text-[0.625rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase"
      >
        Scenarios
      </span>
      <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-1.5">
        {presets.map((preset) => {
          const active = preset.id === activeId;
          return (
            <Button
              key={preset.id}
              type="button"
              size="xs"
              variant={active ? 'secondary' : 'outline'}
              aria-pressed={active}
              className={cn(
                active &&
                  'border-primary/45 bg-[color-mix(in_oklch,var(--accent)_12%,var(--glass))] font-semibold text-primary',
              )}
              onClick={() => onPreset(preset)}
            >
              {preset.label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

interface MergeSettingsProps {
  controls: readonly ControlSpec[];
  flow: number;
  mergeAt: number;
  takeTurns: boolean;
  onFlow(value: number): void;
  onMergeAt(value: number): void;
  onTakeTurns(value: boolean): void;
}

export function MergeSettings({
  controls,
  flow,
  mergeAt,
  takeTurns,
  onFlow,
  onMergeAt,
  onTakeTurns,
}: MergeSettingsProps) {
  const toggleId = useId();
  const flowControl = controls.find((control) => control.id === 'flow');
  const mergeControl = controls.find((control) => control.id === 'mergeAt');
  const toggleControl = controls.find((control) => control.id === 'takeTurns');
  const toggleLabel = toggleControl?.kind === 'toggle' ? toggleControl.label : 'Take turns';

  return (
    <div className="grid gap-3">
      {flowControl?.kind === 'range' ? (
        <NumberSlider
          label={flowControl.label}
          value={flow}
          min={flowControl.min}
          max={flowControl.max}
          step={flowControl.step}
          unit={flowControl.unit}
          onChange={onFlow}
        />
      ) : null}
      {mergeControl?.kind === 'range' ? (
        <NumberSlider
          label={mergeControl.label}
          value={mergeAt}
          min={mergeControl.min}
          max={mergeControl.max}
          step={mergeControl.step}
          unit={mergeControl.unit}
          onChange={onMergeAt}
        />
      ) : null}
      <div className="flex min-h-11 items-center justify-between gap-3">
        <div className="grid gap-0.5">
          <label className="text-sm font-semibold" htmlFor={toggleId}>
            {toggleLabel}
          </label>
          <p className="text-xs leading-snug text-muted-foreground">
            Open-lane drivers leave room for the next car.
          </p>
        </div>
        <Switch id={toggleId} checked={takeTurns} onCheckedChange={onTakeTurns} />
      </div>
    </div>
  );
}
