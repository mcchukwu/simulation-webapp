import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform,filter] outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring active:not-aria-[haspopup]:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          'border-[color-mix(in_oklch,var(--accent-ink)_18%,transparent)] bg-[linear-gradient(135deg,var(--accent),color-mix(in_oklch,var(--accent),var(--glow)_28%))] text-primary-foreground shadow-[0_0_20px_color-mix(in_oklch,var(--accent)_30%,transparent),inset_0_1px_0_color-mix(in_oklch,var(--accent-ink)_18%,transparent)] not-disabled:hover:brightness-110 not-disabled:hover:shadow-[0_0_30px_color-mix(in_oklch,var(--accent)_55%,transparent),inset_0_1px_0_color-mix(in_oklch,var(--accent-ink)_18%,transparent)] not-disabled:active:brightness-95',
        outline:
          'border-[color-mix(in_oklch,var(--control-border)_55%,transparent)] bg-transparent text-foreground not-disabled:hover:border-[color-mix(in_oklch,var(--accent)_55%,transparent)] not-disabled:hover:bg-[color-mix(in_oklch,var(--accent)_8%,transparent)] aria-expanded:border-[color-mix(in_oklch,var(--accent)_55%,transparent)]',
        secondary:
          'border-[color-mix(in_oklch,var(--control-border)_55%,transparent)] bg-[color-mix(in_oklch,var(--glass)_70%,transparent)] text-foreground shadow-[inset_0_1px_0_color-mix(in_oklch,var(--text)_8%,transparent)] backdrop-blur-md not-disabled:hover:border-[color-mix(in_oklch,var(--accent)_55%,transparent)] not-disabled:hover:bg-[color-mix(in_oklch,var(--accent)_10%,var(--glass))] aria-expanded:border-[color-mix(in_oklch,var(--accent)_55%,transparent)]',
        ghost:
          'text-foreground not-disabled:hover:bg-[color-mix(in_oklch,var(--glass)_70%,transparent)] not-disabled:hover:text-foreground aria-expanded:bg-[color-mix(in_oklch,var(--glass)_70%,transparent)]',
        destructive:
          'border-[color-mix(in_oklch,var(--danger)_30%,transparent)] bg-[color-mix(in_oklch,var(--danger)_12%,transparent)] text-danger not-disabled:hover:bg-[color-mix(in_oklch,var(--danger)_22%,transparent)] focus-visible:border-danger focus-visible:ring-danger dark:bg-[color-mix(in_oklch,var(--danger)_18%,transparent)] dark:not-disabled:hover:bg-[color-mix(in_oklch,var(--danger)_28%,transparent)]',
        link: 'text-primary underline-offset-4 not-disabled:hover:underline',
        hud: 'border-[color-mix(in_oklch,var(--stage-border)_75%,transparent)] bg-[color-mix(in_oklch,var(--stage-glass)_45%,transparent)] text-stage-text shadow-[inset_0_1px_0_color-mix(in_oklch,var(--stage-text)_10%,transparent)] backdrop-blur-md not-disabled:hover:border-stage-accent not-disabled:hover:bg-[color-mix(in_oklch,var(--stage-text)_10%,transparent)] not-disabled:hover:text-stage-accent aria-expanded:border-stage-accent aria-expanded:text-stage-accent aria-pressed:border-stage-accent aria-pressed:bg-[color-mix(in_oklch,var(--stage-accent)_16%,transparent)] aria-pressed:text-stage-accent focus-visible:border-stage-accent focus-visible:ring-stage-accent',
      },
      size: {
        default:
          'h-11 gap-2 px-5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4',
        xs: "h-11 gap-1 rounded-[min(var(--radius-md),10px)] px-3 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-11 gap-1 rounded-[min(var(--radius-md),12px)] px-4 text-sm in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3 [&_svg:not([class*='size-'])]:size-4",
        lg: 'h-12 gap-2 px-6 has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5',
        icon: 'size-11',
        'icon-xs':
          "size-11 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-4",
        'icon-sm':
          'size-11 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg',
        'icon-lg': 'size-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
