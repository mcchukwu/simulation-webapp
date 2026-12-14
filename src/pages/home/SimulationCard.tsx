import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { Category, SimulationEntry } from '../../content/types';
import { sentenceCase } from '../../playground/labels';
import { TONE_BADGE, TONE_CLASS } from './tone';

interface SimulationCardProps {
  entry: SimulationEntry;
  category: Category;
}

export function SimulationCard({ entry, category }: SimulationCardProps) {
  return (
    <Link
      to={`/sim/${entry.slug}`}
      data-slot="simulation-card"
      className={cn(
        'group/card-link block h-full rounded-lg no-underline',
        TONE_CLASS[category.accent],
      )}
    >
      <Card className="h-full border-border/80 transition-[border-color,box-shadow,transform] duration-200 group-hover/card-link:-translate-y-0.5 group-hover/card-link:border-[color-mix(in_oklch,var(--tone)_45%,transparent)] group-hover/card-link:shadow-[0_18px_50px_color-mix(in_oklch,var(--tone)_14%,transparent)]">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={TONE_BADGE[category.accent]}>{category.title}</Badge>
            <Badge variant="neutral">{sentenceCase(entry.meta.difficulty)}</Badge>
          </div>
          <CardTitle className="mt-1 font-display text-lg transition-colors group-hover/card-link:text-[color-mix(in_oklch,var(--tone)_75%,var(--text))]">
            {entry.meta.title}
          </CardTitle>
          <CardDescription className="line-clamp-3">{entry.meta.summary}</CardDescription>
        </CardHeader>
        <CardContent className="mt-auto">
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
            Play
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform duration-200 group-hover/card-link:translate-x-1"
            />
          </span>
        </CardContent>
      </Card>
    </Link>
  );
}
