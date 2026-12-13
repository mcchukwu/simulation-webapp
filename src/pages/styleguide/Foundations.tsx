import { COLOUR_TOKENS } from '../../design/colours';
import { Section } from './Section';
import { TYPE_TOKENS } from './data';

export function ColourSection({ colours }: { colours: Record<string, string> }) {
  return (
    <Section
      id="sg-colour"
      title="Colour"
      description="Colour roles, not raw values. Components ask for a role and the theme decides the hex, so a new theme never needs a component change."
    >
      <ul className="grid list-none grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3 p-0">
        {COLOUR_TOKENS.map((token) => (
          <li
            className="flex min-w-0 items-center gap-3 rounded-lg border border-border/55 bg-surface/70 px-3 py-2 shadow-[inset_0_1px_0_color-mix(in_oklch,var(--text)_5%,transparent)]"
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
  );
}

export function TypeSection() {
  return (
    <Section
      id="sg-type"
      title="Type"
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
  );
}
