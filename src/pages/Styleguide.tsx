import { useEffect, useState, type ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { COLOUR_TOKENS } from '../design/colours';
import { useTheme } from '../theme/useTheme';
import { NumberSlider } from '../ui/NumberSlider';
import { Page } from './Page';

interface TypeToken {
  token: string;
  use: string;
  text: string;
  className: string;
}

const TYPE_TOKENS: TypeToken[] = [
  {
    token: 'display',
    use: 'Home headline',
    text: 'Play with how the world works.',
    className:
      'font-display text-display leading-[1.05] font-semibold tracking-[-0.01em] text-balance',
  },
  {
    token: '3xl',
    use: 'Page title',
    text: 'Style guide',
    className: 'font-display text-3xl font-semibold tracking-[-0.01em] text-balance',
  },
  {
    token: '2xl',
    use: 'Section title',
    text: 'Colour',
    className: 'font-display text-2xl font-semibold tracking-[-0.01em] text-balance',
  },
  {
    token: 'xl',
    use: 'Card title',
    text: 'The Lorenz attractor',
    className: 'font-display text-xl font-semibold tracking-[-0.01em] text-balance',
  },
  {
    token: 'lg',
    use: 'Lede',
    text: 'A free library of interactive simulations.',
    className: 'font-display text-lg font-semibold tracking-[-0.01em] text-balance',
  },
  {
    token: 'base',
    use: 'Body',
    text: 'The quick brown fox jumps over the lazy dog.',
    className: 'font-sans text-base leading-relaxed font-normal text-pretty',
  },
  {
    token: 'sm',
    use: 'Control label',
    text: 'Trail length',
    className: 'font-sans text-sm leading-relaxed font-normal text-pretty',
  },
  {
    token: 'xs',
    use: 'Caption',
    text: 'Updated a moment ago',
    className: 'font-sans text-xs leading-relaxed font-normal text-pretty',
  },
];

const BUTTON_VARIANTS = [
  { name: 'Primary', variant: 'default' },
  { name: 'Secondary', variant: 'secondary' },
  { name: 'Ghost', variant: 'ghost' },
] as const;

const BUTTON_STATES = ['Default', 'Hover', 'Active', 'Disabled'] as const;

const CHIP_OPTIONS = ['Chaos', 'Life and swarms', 'Waves and light'];

const BADGES = [
  { label: 'Neutral', variant: 'neutral' },
  { label: 'Chaos', variant: 'accent' },
  { label: 'Stable', variant: 'success' },
  { label: 'Careful', variant: 'warning' },
  { label: 'Broken', variant: 'destructive' },
  { label: 'New', variant: 'info' },
] as const;

function stateClass(state: (typeof BUTTON_STATES)[number], variant: string): string {
  if (state === 'Hover') {
    return variant === 'ghost' ? 'bg-muted text-foreground' : '-translate-y-px brightness-110';
  }
  if (state === 'Active') {
    return 'translate-y-px brightness-95';
  }
  return '';
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-4 border-t border-border/60 pt-8" aria-labelledby={id}>
      <header className="grid gap-2">
        <h2 id={id} className="text-2xl">
          {title}
        </h2>
        <p className="max-w-[70ch] text-muted-foreground">{description}</p>
      </header>
      {children}
    </section>
  );
}

function useColourValues(theme: string): Record<string, string> {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const next: Record<string, string> = {};
    for (const token of COLOUR_TOKENS) {
      next[token] = styles.getPropertyValue(`--${token}`).trim();
    }
    // The computed values live in the DOM, so this effect is the sync point.
    // oxlint-disable-next-line react/set-state-in-effect
    setValues(next);
  }, [theme]);

  return values;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return reduced;
}

export function Styleguide() {
  const { theme, toggleTheme } = useTheme();
  const colours = useColourValues(theme);
  const reducedMotion = usePrefersReducedMotion();
  const [selectedChips, setSelectedChips] = useState<string[]>(['Chaos']);
  const [speed, setSpeed] = useState(1);
  const [gravity, setGravity] = useState(9.81);
  const [angle, setAngle] = useState(-45);
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  function toggleChip(chip: string) {
    setSelectedChips((current) =>
      current.includes(chip) ? current.filter((item) => item !== chip) : [...current, chip],
    );
  }

  return (
    <Page eyebrow="Reference" title="Style guide">
      <p className="max-w-[60ch] text-lg text-muted-foreground">
        Every colour, type size and control in the interface, drawn from the same tokens the app
        uses. Change the theme and the whole page follows.
      </p>

      <div className="glass flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="min-w-0 flex-1 basis-[260px]">
          <p className="font-display text-lg font-semibold">Viewing the {theme} theme</p>
          <p className="max-w-[56ch] text-sm text-muted-foreground">
            Both themes are checked for contrast. Switch here, or from the top bar, and the header
            stays in step.
          </p>
        </div>
        <Button variant="secondary" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          Switch to {nextTheme}
        </Button>
      </div>

      <Section
        id="sg-colour"
        title="Colour"
        description="Colour roles, not raw values. Components ask for a role and the theme decides the hex, so a new theme never needs a component change."
      >
        <ul className="grid list-none grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3 p-0">
          {COLOUR_TOKENS.map((token) => (
            <li
              className="flex min-w-0 items-center gap-3 rounded-md border border-border/55 bg-surface/70 px-3 py-2"
              key={token}
            >
              <span
                className="size-10 shrink-0 rounded-sm border border-border"
                style={{ background: `var(--${token})` }}
                aria-hidden="true"
              />
              <span className="grid min-w-0 text-xs leading-snug">
                <code className="text-foreground">--{token}</code>
                <span className="font-mono text-muted-foreground">{colours[token] ?? '...'}</span>
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="sg-type"
        title="Type scale"
        description="Space Grotesk for headings, the system font for reading. Sizes are rem based, so the browser text size still wins."
      >
        <ul className="grid list-none gap-5 p-0">
          {TYPE_TOKENS.map((type) => (
            <li className="grid gap-1 border-b border-border/40 pb-4" key={type.token}>
              <span className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                <code className="text-primary">text-{type.token}</code>
                <span>{type.use}</span>
              </span>
              <span className={type.className}>{type.text}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="sg-buttons"
        title="Buttons"
        description="Three variants at four states. Hover and active are simulated here so they are visible on a touch screen; the real controls use the same styles."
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

      <Section
        id="sg-focus"
        title="Focus ring"
        description="A visible ring in the focus colour with an offset. It appears for keyboard use and never relies on colour alone. Tab through this page to see it on every control."
      >
        <div className="flex flex-wrap items-center gap-4">
          <Button className="ring-2 ring-focus ring-offset-2 ring-offset-background">
            Focused control
          </Button>
          <p className="max-w-[70ch] text-sm text-muted-foreground">
            Sample ring shown without clicking.
          </p>
        </div>
      </Section>

      <Section
        id="sg-chips"
        title="Chips"
        description={
          <>
            Pressable filters. Selection uses a border and a tint, plus <code>aria-pressed</code>{' '}
            for assistive technology. These three are live.
          </>
        }
      >
        <div className="flex flex-wrap gap-2" role="group" aria-label="Category filter example">
          {CHIP_OPTIONS.map((chip) => {
            const selected = selectedChips.includes(chip);
            return (
              <Button
                key={chip}
                variant="outline"
                aria-pressed={selected}
                onClick={() => toggleChip(chip)}
                className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-foreground"
              >
                {chip}
              </Button>
            );
          })}
        </div>
      </Section>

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

      <Section
        id="sg-glass"
        title="Glass panel"
        description="The surface behind HUD docks and drawers: a translucent fill, a thin border and a backdrop blur. It must stay readable over the busiest scene."
      >
        <div className="glass-stage grid min-h-[260px] place-items-center overflow-hidden rounded-xl p-6">
          <div className="glass grid w-full max-w-[420px] gap-3 p-6">
            <p className="text-xs font-semibold text-primary">HUD panel</p>
            <h3 className="text-xl">Trail length</h3>
            <p className="text-sm text-muted-foreground">
              A panel floats over the scene without hiding it. Text and controls keep their contrast
              against whatever is behind.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button>Play</Button>
              <Button variant="secondary">Reset</Button>
            </div>
          </div>
        </div>
      </Section>

      <Section
        id="sg-motion"
        title="Motion"
        description="Motion uses the duration and easing tokens and animates transform and opacity only. The demo loops; with reduced motion on, it stays still."
      >
        <div
          className="@container relative h-16 overflow-hidden rounded-lg border border-border/60 bg-surface/65"
          aria-hidden="true"
        >
          <span className="absolute top-1/2 left-0 -mt-3 size-6 animate-[sg-slide_2.8s_var(--ease-in-out)_infinite_alternate] rounded-full bg-primary shadow-[0_0_28px_var(--accent)] motion-reduce:animate-none" />
        </div>
        <p className="max-w-[70ch] text-sm text-muted-foreground">
          Reduced motion is {reducedMotion ? 'on' : 'off'}. Fast: 140 ms, base: 240 ms, slow: 420
          ms.
        </p>
      </Section>

      <Section
        id="sg-sliders"
        title="Number slider"
        description="A 220 to 300 px track for broad changes, with an editable box for exact values. Type a number and press Enter or leave the field: it snaps to the step and stays inside the range. Escape restores the current value. These three are live."
      >
        <div className="grid w-full max-w-[420px] gap-6">
          <NumberSlider
            label="Speed"
            value={speed}
            min={0.1}
            max={4}
            step={0.1}
            unit="×"
            onChange={setSpeed}
          />
          <NumberSlider
            label="Gravity"
            value={gravity}
            min={0}
            max={25}
            step={0.01}
            unit="m/s²"
            onChange={setGravity}
          />
          <NumberSlider
            label="Launch angle"
            value={angle}
            min={-90}
            max={90}
            step={1}
            unit="°"
            onChange={setAngle}
          />
        </div>
      </Section>
    </Page>
  );
}
