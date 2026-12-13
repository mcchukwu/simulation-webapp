interface HudTitleProps {
  category: string;
  title: string;
  /** The stage page uses h1; the style guide sample must not add a second one. */
  heading?: 'h1' | 'h2' | 'p';
}

export function HudTitle({ category, title, heading = 'h1' }: HudTitleProps) {
  const Heading = heading;
  return (
    <div className="glass-overlay hud-frame min-w-0 px-5 py-3 pl-6">
      <p className="font-display text-xs font-semibold tracking-[0.14em] text-stage-accent uppercase">
        {category.replace(/-/g, ' ')}
      </p>
      <Heading className="text-lg font-semibold text-stage-text sm:text-xl">{title}</Heading>
    </div>
  );
}
