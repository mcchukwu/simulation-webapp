import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Section } from './Section';
import { BADGES, BUTTON_STATES, BUTTON_VARIANTS, CHIP_OPTIONS, stateClass } from './data';

export function ButtonsSection() {
  return (
    <Section
      id="sg-buttons"
      title="Buttons"
      description="Three variants at four states. Hover and active are simulated with the same classes the real controls use, so they are visible on a touch screen."
    >
      <div className="grid gap-4">
        {BUTTON_VARIANTS.map((variant) => (
          <div className="grid gap-2" key={variant.name}>
            <span className="text-sm font-semibold text-muted-foreground">{variant.name}</span>
            <div className="flex flex-wrap gap-2">
              {BUTTON_STATES.map((state) => (
                <Button
                  key={state}
                  variant={variant.variant}
                  disabled={state === 'Disabled'}
                  className={stateClass(state, variant.variant)}
                >
                  {state}
                </Button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}

export function FocusSection() {
  return (
    <Section
      id="sg-focus"
      title="Focus ring"
      description="A visible 3 px ring in the focus colour. It appears for keyboard use and never relies on colour alone. Tab through this page to see it on every control."
    >
      <div className="flex flex-wrap items-center gap-4">
        <Button className="border-ring ring-3 ring-ring/50">Focused control</Button>
        <p className="max-w-[70ch] text-sm text-muted-foreground">
          Sample ring shown without clicking.
        </p>
      </div>
    </Section>
  );
}

export function ChipsSection() {
  const [selectedChips, setSelectedChips] = useState<string[]>(['Chaos']);

  function toggleChip(chip: string) {
    setSelectedChips((current) =>
      current.includes(chip) ? current.filter((item) => item !== chip) : [...current, chip],
    );
  }

  return (
    <Section
      id="sg-chips"
      title="Chips"
      description={
        <>
          Pressable filters. Selection uses a border and a tint, plus <code>aria-pressed</code> for
          assistive technology. These three are live.
        </>
      }
    >
      <div className="flex flex-wrap gap-2" role="group" aria-label="Category filter example">
        {CHIP_OPTIONS.map((chip) => (
          <Button
            key={chip}
            variant="outline"
            aria-pressed={selectedChips.includes(chip)}
            onClick={() => toggleChip(chip)}
            className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-foreground"
          >
            {chip}
          </Button>
        ))}
      </div>
    </Section>
  );
}

export function BadgesSection() {
  return (
    <Section
      id="sg-badges"
      title="Badges"
      description="Small non-interactive labels for status, difficulty and category. The tone sets the colour; the text always carries the meaning."
    >
      <div className="flex flex-wrap items-center gap-2">
        {BADGES.map((badge) => (
          <Badge key={badge.label} variant={badge.variant}>
            {badge.label}
          </Badge>
        ))}
      </div>
    </Section>
  );
}
