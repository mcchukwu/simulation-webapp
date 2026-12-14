import { Link } from 'react-router';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { Category } from '../../content/types';
import { countLabel } from './catalogue';
import { TONE_CLASS } from './tone';

interface CategoryCardProps {
  category: Category;
  count: number;
}

export function CategoryCard({ category, count }: CategoryCardProps) {
  return (
    <Link
      to={`/category/${category.slug}`}
      data-slot="category-card"
      className={cn(
        'group/card-link block h-full rounded-lg no-underline',
        TONE_CLASS[category.accent],
      )}
    >
      <Card className="relative h-full border-border/80 transition-[border-color,box-shadow,transform] duration-200 group-hover/card-link:-translate-y-0.5 group-hover/card-link:border-[color-mix(in_oklch,var(--tone)_45%,transparent)] group-hover/card-link:shadow-[0_18px_50px_color-mix(in_oklch,var(--tone)_14%,transparent)]">
        <div aria-hidden className="category-glow absolute inset-0" />
        <span
          aria-hidden
          className="absolute -top-10 -right-10 size-40 rounded-full border border-[color-mix(in_oklch,var(--tone)_24%,transparent)]"
        />
        <span
          aria-hidden
          className="absolute -top-3 -right-3 size-24 rounded-full border border-[color-mix(in_oklch,var(--tone)_18%,transparent)]"
        />
        <CardHeader className="relative">
          <CardTitle className="font-display text-lg transition-colors group-hover/card-link:text-[color-mix(in_oklch,var(--tone)_75%,var(--text))]">
            {category.title}
          </CardTitle>
          <CardDescription className="line-clamp-2">{category.tagline}</CardDescription>
        </CardHeader>
        <CardContent className="relative mt-auto text-sm text-muted-foreground">
          {countLabel(count, 'simulation')}
        </CardContent>
      </Card>
    </Link>
  );
}
