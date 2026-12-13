import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Section } from './Section';
import { BUTTON_STATES, BUTTON_VARIANTS, stateClass } from './data';

export function ButtonsSection() {
  return (
    <Section
      id="sg-buttons"
      title="Buttons"
      description="Console keys rather than flat blocks: the primary action carries the accent glow and secondary actions sit on glass. Hover, active and focus are simulated in the table so the states stay visible on a touch screen. The header and the stage HUD use the same component, radius and focus outline."
    >
      <div
        className="min-w-0 overflow-x-auto rounded-lg border border-border/60 bg-background/60"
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
              <tr key={variant.variant} className="border-b border-border/40 last:border-0">
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-background px-4 py-3 text-sm font-semibold text-foreground"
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
    </Section>
  );
}

export function FocusSection() {
  return (
    <Section
      id="sg-focus"
      title="Focus"
      description="A 2 px outline in the focus colour, offset from the control so it never merges with its background. It appears for keyboard use and never relies on colour alone. Tab through this page to see it."
    >
      <div className="flex flex-wrap items-center gap-4">
        <Button className="outline-2 outline-offset-[3px] outline-focus">Focused control</Button>
        <p className="max-w-[70ch] text-sm text-muted-foreground">
          The sample outline is drawn without clicking. It uses the same token as the browser focus
          outline on every control.
        </p>
      </div>
    </Section>
  );
}
