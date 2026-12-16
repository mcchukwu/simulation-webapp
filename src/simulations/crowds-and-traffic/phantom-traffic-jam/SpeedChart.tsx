import { useId } from 'react';
import { MAX_SPEED } from './model';
import { CHART_SAMPLES } from './readout';

const TOP_SPEED = MAX_SPEED * 3.6;

export function SpeedChart({ values }: { values: readonly number[] }) {
  const gradientId = useId();
  const samples =
    values.length === CHART_SAMPLES ? values : new Array<number>(CHART_SAMPLES).fill(0);
  const points = samples.map((value, index) => {
    const x = (index / (CHART_SAMPLES - 1)) * 100;
    const ratio = Math.max(0, Math.min(1, value / TOP_SPEED));
    return [x, 36 - ratio * 28] as const;
  });
  const line = points
    .map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`)
    .join(' ');
  const area = `${line} L100,40 L0,40 Z`;
  const last = points[points.length - 1]!;
  const now = values.length > 0 ? values[values.length - 1]! : 0;

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
        <span>Speed history</span>
        <span className="normal-case tracking-normal">last 6 s</span>
      </div>
      <div className="relative h-16 overflow-hidden rounded-lg border border-border/60 bg-[color-mix(in_oklch,var(--glass)_45%,transparent)]">
        <svg
          role="img"
          aria-label={`Average speed over the last six seconds, now ${Math.round(now)} kilometres per hour`}
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopOpacity="0.42" style={{ stopColor: 'var(--accent)' }} />
              <stop offset="100%" stopOpacity="0" style={{ stopColor: 'var(--accent)' }} />
            </linearGradient>
          </defs>
          <line
            x1="0"
            y1="36"
            x2="100"
            y2="36"
            style={{ stroke: 'var(--border)' }}
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="0"
            y1="8"
            x2="100"
            y2="8"
            style={{ stroke: 'var(--border)' }}
            strokeWidth="1"
            strokeDasharray="2 3"
            vectorEffect="non-scaling-stroke"
          />
          <path d={area} style={{ fill: `url(#${gradientId})` }} />
          <path
            d={line}
            fill="none"
            style={{ stroke: 'var(--accent)' }}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <circle
            cx={last[0]}
            cy={last[1]}
            r="2.2"
            style={{ fill: 'var(--accent)' }}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    </div>
  );
}
