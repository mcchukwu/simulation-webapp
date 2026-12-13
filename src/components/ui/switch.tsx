'use client';

import * as React from 'react';
import { cn } from 'cn';
import { Switch as SwitchPrimitive } from 'radix-ui';

function Switch({
  className,
  size = 'default',
  tone = 'default',
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: 'sm' | 'default';
  tone?: 'default' | 'stage';
}) {
  const stage = tone === 'stage';

  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        'peer group/switch relative inline-flex shrink-0 items-center rounded-full border border-transparent transition-[background-color,border-color,box-shadow,transform] outline-none group-has-[:focus-visible]/field-label:border-transparent group-has-[:focus-visible]/field-label:ring-0 after:absolute after:-inset-x-3 after:-inset-y-[13px] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=default]:h-[18.4px] data-[size=default]:w-[32px] data-[size=sm]:h-[14px] data-[size=sm]:w-[24px] dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:bg-primary data-checked:shadow-[0_0_16px_color-mix(in_oklch,var(--accent)_45%,transparent)] data-unchecked:border-[color-mix(in_oklch,var(--control-border)_55%,transparent)] data-unchecked:bg-input dark:data-unchecked:bg-input/80 data-disabled:cursor-not-allowed data-disabled:opacity-50',
        stage &&
          'focus-visible:border-stage-accent focus-visible:ring-stage-accent data-checked:bg-stage-accent data-checked:shadow-[0_0_16px_color-mix(in_oklch,var(--stage-accent)_55%,transparent)] data-unchecked:border-stage-border data-unchecked:bg-[color-mix(in_oklch,var(--stage-glass)_82%,transparent)] dark:data-unchecked:bg-[color-mix(in_oklch,var(--stage-glass)_82%,transparent)]',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          'pointer-events-none block rounded-full bg-background ring-0 transition-transform group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-checked:translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-checked:translate-x-[calc(100%-2px)] dark:data-checked:bg-primary-foreground group-data-[size=default]/switch:data-unchecked:translate-x-0 group-data-[size=sm]/switch:data-unchecked:translate-x-0 dark:data-unchecked:bg-foreground',
          stage &&
            'bg-stage-text data-checked:bg-stage-glass dark:data-checked:bg-stage-glass dark:data-unchecked:bg-stage-text',
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
