import { useId, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Section } from './Section';
import { BADGES, CHIP_OPTIONS } from './data';

export function InputsSection() {
  const nameId = useId();
  const qualityId = useId();
  const switchId = useId();
  const errorId = useId();
  const errorHelpId = useId();
  const lockedId = useId();
  const [quality, setQuality] = useState('high');
  const [autoRotate, setAutoRotate] = useState(true);

  return (
    <Section
      id="sg-inputs"
      title="Inputs and switches"
      description="Every text field, menu and switch keeps a 44 px touch target and a full-opacity focus ring. The menu opens as a real popover, so keyboard use and Escape work the same as the rest of the app."
    >
      <div className="glass grid gap-5 p-5 md:grid-cols-2">
        <div className="grid gap-2">
          <label className="text-sm font-semibold" htmlFor={nameId}>
            Simulation name
          </label>
          <Input id={nameId} placeholder="Search simulations" />
          <p className="text-xs text-muted-foreground">A text field with a clear placeholder.</p>
        </div>

        <div className="grid gap-2">
          <label className="text-sm font-semibold" htmlFor={qualityId}>
            Quality
          </label>
          <Select value={quality} onValueChange={setQuality}>
            <SelectTrigger id={qualityId}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">A menu with a 44 px row for each choice.</p>
        </div>

        <div className="grid gap-2 md:col-span-2">
          <div className="flex min-h-11 items-center justify-between gap-4 rounded-lg border border-border/55 bg-surface/50 px-3 py-2">
            <div className="grid gap-0.5">
              <label className="text-sm font-semibold" htmlFor={switchId}>
                Auto-rotate the camera
              </label>
              <p className="text-xs text-muted-foreground">
                The switch is {autoRotate ? 'on' : 'off'}.
              </p>
            </div>
            <Switch id={switchId} checked={autoRotate} onCheckedChange={setAutoRotate} />
          </div>
        </div>

        <div className="grid gap-2">
          <label className="text-sm font-semibold" htmlFor={errorId}>
            Invalid value
          </label>
          <Input
            id={errorId}
            aria-invalid="true"
            aria-describedby={errorHelpId}
            defaultValue="not a number"
          />
          <p className="text-xs text-danger" id={errorHelpId}>
            Enter a number between 0 and 100.
          </p>
        </div>

        <div className="grid gap-2">
          <label className="text-sm font-semibold" htmlFor={lockedId}>
            Locked field
          </label>
          <Input id={lockedId} disabled defaultValue="Read only" />
          <p className="text-xs text-muted-foreground">A disabled field keeps its label visible.</p>
        </div>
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
      description="Pressable filters. Selection uses a border, a tint and the accent, plus aria-pressed for assistive technology. These three are live."
    >
      <div className="flex flex-wrap gap-2" role="group" aria-label="Category filter example">
        {CHIP_OPTIONS.map((chip) => (
          <Button
            key={chip}
            variant="outline"
            aria-pressed={selectedChips.includes(chip)}
            onClick={() => toggleChip(chip)}
            className="aria-pressed:border-primary aria-pressed:bg-[color-mix(in_oklch,var(--accent)_12%,transparent)] aria-pressed:text-foreground"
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
