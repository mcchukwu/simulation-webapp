import { useId, useState, type ChangeEvent } from 'react';
import { clampToStep, formatSliderValue, parseSliderInput } from './slider';
import './NumberSlider.css';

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

/**
 * A labelled range slider with an editable number box. The slider is easy for
 * broad changes; the box is for exact values, which a long track cannot give.
 */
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

  function handleRange(event: ChangeEvent<HTMLInputElement>) {
    setDraft(null);
    onChange(clampToStep(Number(event.target.value), min, max, step));
  }

  return (
    <div className="number-slider">
      <label className="number-slider__label" htmlFor={`${id}-range`}>
        {label}
      </label>

      <div className="number-slider__row">
        <div className="number-slider__track">
          <input
            id={`${id}-range`}
            className="number-slider__range"
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            aria-valuetext={unit ? `${formatSliderValue(value, step)} ${unit}` : undefined}
            onChange={handleRange}
          />
          <div className="number-slider__bounds" aria-hidden="true">
            <span>{formatSliderValue(min, step)}</span>
            <span>{formatSliderValue(max, step)}</span>
          </div>
        </div>

        <div className="number-slider__box">
          <input
            className="number-slider__number"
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
            <span className="number-slider__unit" aria-hidden="true">
              {unit}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
