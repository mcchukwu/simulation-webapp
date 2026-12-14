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
  onChange,
}: NumberSliderProps) {
  const id = useId();
  // While the visitor types, the draft is theirs. Otherwise the value follows the prop.
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? formatSliderValue(value, step);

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
      <label className="text-sm font-semibold" htmlFor={`${id}-value`}>
        {label}
      </label>

      <div className="flex flex-wrap items-start gap-x-1.5 gap-y-2" data-slot="number-slider-row">
        <div
          className="min-w-[180px] max-w-[300px] flex-1 basis-[180px]"
          data-slot="number-slider-track"
        >
          <Slider
            className="h-11"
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
            className="flex justify-between text-xs leading-none tabular-nums text-muted-foreground"
            aria-hidden="true"
          >
            <span>{formatSliderValue(min, step)}</span>
            <span>{formatSliderValue(max, step)}</span>
          </div>
        </div>

        <div className="flex h-11 w-[72px] items-center rounded-md bg-[color-mix(in_oklch,var(--glass)_55%,transparent)] shadow-[inset_0_1px_0_color-mix(in_oklch,var(--text)_5%,transparent)] outline-1 -outline-offset-1 outline-input transition-[outline-color] focus-within:outline-focus">
          <Input
            id={`${id}-value`}
            className="h-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-1 text-right text-sm tabular-nums shadow-none outline-none"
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
            <span className="pr-1 text-xs text-muted-foreground" aria-hidden="true">
              {unit}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
