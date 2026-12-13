import { useId, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { clampToStep, formatSliderValue, parseSliderInput } from './slider';

export interface NumberSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  /** Step size. Positive; defaults to 1. */
  step?: number;
  /** Short suffix shown in the number box, such as an SI unit. */
  unit?: string;
  /** Use the fixed dark stage roles when the slider sits in the HUD. */
  tone?: 'default' | 'stage';
  onChange: (value: number) => void;
}

/** Fine control is hard on a long track, so exact values get an editable box. */
export function NumberSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  tone = 'default',
  onChange,
}: NumberSliderProps) {
  const id = useId();
  // While the visitor types, the draft is theirs. Otherwise the value follows the prop.
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? formatSliderValue(value, step);
  const stage = tone === 'stage';

  function commitDraft() {
    if (draft === null) {
      return;
    }

    const parsed = parseSliderInput(draft, min, max, step);
    setDraft(null);
    if (parsed !== null && parsed !== value) {
      onChange(parsed);
    }
  }

  return (
    <div className="grid min-w-0 gap-2" data-slot="number-slider">
      <label
        className={stage ? 'text-sm font-semibold text-stage-text' : 'text-sm font-semibold'}
        htmlFor={`${id}-value`}
      >
        {label}
      </label>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-2" data-slot="number-slider-row">
        <div
          className="min-w-[180px] max-w-[300px] flex-1 basis-[180px]"
          data-slot="number-slider-track"
        >
          <Slider
            className="h-11"
            tone={tone}
            min={min}
            max={max}
            step={step}
            value={[value]}
            thumbLabel={label}
            thumbValueText={unit ? `${formatSliderValue(value, step)} ${unit}` : undefined}
            onValueChange={([next]) => {
              setDraft(null);
              onChange(clampToStep(next, min, max, step));
            }}
          />
          <div
            className={
              stage
                ? 'flex justify-between text-xs tabular-nums text-stage-text-dim'
                : 'flex justify-between text-xs tabular-nums text-muted-foreground'
            }
            aria-hidden="true"
          >
            <span>{formatSliderValue(min, step)}</span>
            <span>{formatSliderValue(max, step)}</span>
          </div>
        </div>

        <div className="flex items-center gap-0.5">
          <Input
            id={`${id}-value`}
            className={
              stage
                ? 'w-16 border-stage-border bg-[color-mix(in_oklch,var(--stage-glass)_70%,transparent)] text-right tabular-nums text-stage-text focus-visible:border-stage-accent focus-visible:ring-stage-accent'
                : 'w-16 text-right tabular-nums'
            }
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            value={display}
            aria-label={`${label} value`}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commitDraft}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                commitDraft();
              } else if (event.key === 'Escape') {
                event.preventDefault();
                setDraft(null);
              }
            }}
          />
          {unit ? (
            <span
              className={stage ? 'text-xs text-stage-text-dim' : 'text-xs text-muted-foreground'}
              aria-hidden="true"
            >
              {unit}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
