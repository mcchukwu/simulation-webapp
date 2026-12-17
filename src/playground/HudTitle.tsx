import { categoryLabel } from './labels';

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
      <p className="truncate font-display text-[11px] font-semibold tracking-[0.14em] text-primary uppercase">
        {categoryLabel(category)}
      </p>
      <Heading className="truncate text-sm font-semibold text-foreground min-[360px]:text-base sm:text-lg">
        {title}
      </Heading>
    </div>
  );
}
