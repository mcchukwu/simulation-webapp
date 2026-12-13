interface HudTitleProps {
  category: string;
  title: string;
  /** The stage page uses h1; the style guide sample must not add a second one. */
  heading?: 'h1' | 'h2' | 'p';
}

export function HudTitle({ category, title, heading = 'h1' }: HudTitleProps) {
  const Heading = heading;
  return (
    <div className="min-w-0">
      <p className="font-display text-xs font-semibold tracking-[0.14em] text-primary uppercase">
        {category.replace(/-/g, ' ')}
      </p>
      <Heading className="text-lg font-semibold text-foreground sm:text-xl">{title}</Heading>
    </div>
  );
}
