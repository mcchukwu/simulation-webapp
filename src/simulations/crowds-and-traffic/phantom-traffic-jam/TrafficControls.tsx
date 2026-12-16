import { CircleStop, Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ControlSpec, ParamValue, Preset } from '../../../engine/contract';
import { NumberSlider } from '../../../ui/NumberSlider';
import { SpeedChart } from './SpeedChart';

interface StatsProps {
  speed: number;
  slow: number;
  history: readonly number[];
}

export function StatsPanel({ speed, slow, history }: StatsProps) {
  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-md border border-border/70 px-2.5 py-1.5">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-wide text-muted-foreground uppercase">
            Average speed
          </p>
          <p className="font-display text-xl leading-tight tabular-nums">
            {Math.round(speed)}
            <span className="ml-1 text-xs font-normal text-muted-foreground">km/h</span>
          </p>
        </div>
        <div className="rounded-md border border-border/70 px-2.5 py-1.5">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-wide text-muted-foreground uppercase">
            Slow cars
          </p>
          <p className="font-display text-xl leading-tight tabular-nums">{slow}</p>
        </div>
      </div>
      <SpeedChart values={history} />
    </div>
  );
}

interface SliderListProps {
  controls: readonly ControlSpec[];
  params: Readonly<Record<string, ParamValue>>;
  onParam(id: string, value: ParamValue): void;
}

export function SliderList({ controls, params, onParam }: SliderListProps) {
  return (
    <div className="grid gap-2">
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
  if (presets.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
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
  );
}

interface ActionRowProps {
  playing: boolean;
  onTogglePlay(): void;
  onReset(): void;
  onBrake(): void;
}

export function ActionRow({ playing, onTogglePlay, onReset, onBrake }: ActionRowProps) {
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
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
      <Button
        type="button"
        variant="secondary"
        size="sm"
        aria-label="Brake a car"
        className="ml-auto"
        onClick={onBrake}
      >
        <CircleStop />
        Brake a car
      </Button>
    </div>
  );
}
