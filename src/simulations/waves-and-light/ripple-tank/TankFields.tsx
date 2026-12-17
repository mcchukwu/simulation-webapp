import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { ControlSpec, ParamValue } from '../../../engine/contract';
import { NumberSlider } from '../../../ui/NumberSlider';

interface SliderFieldsProps {
  controls: readonly ControlSpec[];
  params: Readonly<Record<string, ParamValue>>;
  columns?: 1 | 3;
  onParam(id: string, value: ParamValue): void;
}

export function SliderFields({ controls, params, columns = 1, onParam }: SliderFieldsProps) {
  return (
    <div className={cn('grid gap-3', columns === 3 && 'grid-cols-3 gap-x-4 gap-y-2')}>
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

export function SourceField({
  controls,
  params,
  onParam,
}: {
  controls: readonly ControlSpec[];
  params: Readonly<Record<string, ParamValue>>;
  onParam(id: string, value: ParamValue): void;
}) {
  const id = useId();
  const control = controls.find((item) => item.id === 'source');
  if (control?.kind !== 'toggle') return null;
  const current = params[control.id];
  const checked = typeof current === 'boolean' ? current : control.default;
  return (
    <div className="flex min-h-11 items-center gap-2">
      <label className="text-sm font-semibold" htmlFor={id}>
        {control.label}
      </label>
      <Switch id={id} checked={checked} onCheckedChange={(next) => onParam(control.id, next)} />
    </div>
  );
}

export function BarrierField({
  controls,
  params,
  onParam,
}: {
  controls: readonly ControlSpec[];
  params: Readonly<Record<string, ParamValue>>;
  onParam(id: string, value: ParamValue): void;
}) {
  const labelId = useId();
  const control = controls.find((item) => item.id === 'barrier');
  if (control?.kind !== 'choice') return null;
  const selected = typeof params[control.id] === 'string' ? params[control.id] : control.default;
  return (
    <div className="flex items-center gap-2">
      <p
        id={labelId}
        className="text-[0.625rem] leading-none font-semibold tracking-[0.14em] text-muted-foreground uppercase"
      >
        {control.label}
      </p>
      <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-1.5">
        {control.options.map((option) => {
          const active = option.value === selected;
          return (
            <Button
              key={option.value}
              type="button"
              size="xs"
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
}
