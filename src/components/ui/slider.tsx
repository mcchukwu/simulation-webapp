import * as React from 'react';
import { cn } from 'cn';
import { Slider as SliderPrimitive } from 'radix-ui';

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  tone = 'default',
  thumbLabel,
  thumbValueText,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root> & {
  tone?: 'default' | 'stage';
  thumbLabel?: string;
  thumbValueText?: string;
}) {
  const _values = React.useMemo(
    () => (Array.isArray(value) ? value : Array.isArray(defaultValue) ? defaultValue : [min, max]),
    [value, defaultValue, min, max],
  );
  const stage = tone === 'stage';

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      className={cn(
        'relative flex w-full cursor-pointer touch-none items-center select-none data-disabled:cursor-not-allowed data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className={cn(
          'relative grow overflow-hidden rounded-full data-horizontal:h-1.5 data-horizontal:w-full data-vertical:h-full data-vertical:w-1.5',
          stage ? 'bg-stage-border' : 'bg-border',
        )}
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className={cn(
            'absolute select-none data-horizontal:h-full data-vertical:w-full',
            stage
              ? 'bg-stage-accent shadow-[0_0_10px_color-mix(in_oklch,var(--stage-accent)_45%,transparent)]'
              : 'bg-primary shadow-[0_0_10px_color-mix(in_oklch,var(--accent)_35%,transparent)]',
          )}
        />
      </SliderPrimitive.Track>
      {Array.from({ length: _values.length }, (_, index) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          key={index}
          aria-label={thumbLabel}
          aria-valuetext={thumbValueText}
          className={cn(
            'relative block size-5 shrink-0 rounded-full border-2 ring-ring transition-[color,box-shadow] select-none after:absolute after:-inset-3 not-data-disabled:hover:ring-3 focus-visible:ring-3 focus-visible:outline-hidden not-data-disabled:active:ring-3',
            stage
              ? 'border-stage-glass bg-stage-accent shadow-[0_0_12px_color-mix(in_oklch,var(--stage-accent)_60%,transparent)] focus-visible:ring-stage-accent'
              : 'border-background bg-primary shadow-[0_0_12px_var(--accent)]',
          )}
        />
      ))}
    </SliderPrimitive.Root>
  );
}

export { Slider };
