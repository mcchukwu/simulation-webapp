import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Section } from './Section';
import { BUTTON_STATES, BUTTON_VARIANTS, stateClass } from './data';

export function ButtonsSection() {
  return (
    <Section
      id="sg-buttons"
      title="Buttons"
      description="Console keys rather than flat blocks: the primary action carries the accent glow, secondary actions sit on glass, and the HUD variant is built for the dark stage. Hover, active and focus are simulated in the table so the states stay visible on a touch screen."
    >
      <div
        className="min-w-0 overflow-x-auto rounded-xl border border-border/60 bg-background/60"
        role="region"
        aria-label="Button states table, scrolls sideways on narrow screens"
        tabIndex={0}
      >
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <caption className="sr-only">Button variants and states</caption>
          <thead>
            <tr className="border-b border-border/60">
              <th
                scope="col"
                className="sticky left-0 z-10 bg-background px-4 py-3 font-mono text-xs font-normal text-muted-foreground"
              >
                Variant
              </th>
              {BUTTON_STATES.map((state) => (
                <th
                  key={state}
                  scope="col"
                  className="px-3 py-3 text-xs font-semibold text-muted-foreground"
                >
                  {state}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {BUTTON_VARIANTS.map((variant) => (
              <tr
                key={variant.variant}
                className={cn(
                  'border-b border-border/40 last:border-0',
                  variant.variant === 'hud' && 'bg-shadow',
                )}
              >
                <th
                  scope="row"
                  className={cn(
                    'sticky left-0 z-10 px-4 py-3 text-sm font-semibold',
                    variant.variant === 'hud'
                      ? 'bg-shadow text-stage-text'
                      : 'bg-background text-foreground',
                  )}
                >
                  {variant.name}
                </th>
                {BUTTON_STATES.map((state) => (
                  <td key={state} className="px-3 py-3">
                    <Button
                      variant={variant.variant}
                      disabled={state === 'Disabled'}
                      className={stateClass(state, variant.variant)}
                      aria-label={`${variant.name}, ${state.toLowerCase()}`}
                    >
                      {state}
                    </Button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3">
        <p className="text-sm font-semibold">Sizes and icon keys</p>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="xs">Compact</Button>
          <Button size="sm">Small</Button>
          <Button>Default</Button>
          <Button size="lg">Large</Button>
          <Button size="icon" aria-label="Play sample">
            <Play />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-shadow p-3">
        <Button variant="hud" size="icon" aria-label="Play">
          <Play />
        </Button>
        <Button variant="hud">Presets</Button>
        <Button variant="hud" aria-pressed={true}>
          Sound on
        </Button>
        <span className="font-mono text-xs text-stage-text-dim">
          The hud variant over the stage
        </span>
      </div>
    </Section>
  );
}

export function FocusSection() {
  return (
    <Section
      id="sg-focus"
      title="Focus"
      description="A visible 3 px ring in the focus colour, at full opacity on every control. It appears for keyboard use and never relies on colour alone. Tab through this page to see it."
    >
      <div className="flex flex-wrap items-center gap-4">
        <Button className="border-ring ring-3 ring-ring">Focused control</Button>
        <p className="max-w-[70ch] text-sm text-muted-foreground">
          The sample ring is drawn without clicking. On the dark stage the same ring uses the stage
          accent.
        </p>
      </div>
    </Section>
  );
}
