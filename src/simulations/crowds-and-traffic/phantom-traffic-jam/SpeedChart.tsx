import { MAX_SPEED } from './model';
import { CHART_SAMPLES } from './readout';

const TOP_SPEED = MAX_SPEED * 3.6;

export function SpeedChart({ values }: { values: readonly number[] }) {
  const samples =
    values.length === CHART_SAMPLES ? values : new Array<number>(CHART_SAMPLES).fill(0);
  const points = samples.map((value, index) => {
    const x = (index / (CHART_SAMPLES - 1)) * 100;
    const ratio = Math.max(0, Math.min(1, value / TOP_SPEED));
    return [x, 36 - ratio * 30] as const;
  });
  const line = points
    .map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`)
    .join(' ');
  const area = `${line} L100,40 L0,40 Z`;
  const now = values.length > 0 ? values[values.length - 1]! : 0;

  return (
    <div className="grid gap-1">
      <div className="flex items-center justify-between text-xs leading-none text-muted-foreground">
        <span>Average speed</span>
        <span>last 6 s</span>
      </div>
      <svg
        role="img"
        aria-label={`Average speed over the last six seconds, now ${Math.round(now)} kilometres per hour`}
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
        className="h-10 w-full rounded-md border border-border/60 bg-[color-mix(in_oklch,var(--glass)_40%,transparent)]"
      >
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
          y1="6"
          x2="100"
          y2="6"
          style={{ stroke: 'var(--border)' }}
          strokeWidth="1"
          strokeDasharray="2 3"
          vectorEffect="non-scaling-stroke"
        />
        <path d={area} style={{ fill: 'color-mix(in srgb, var(--accent) 16%, transparent)' }} />
        <path
          d={line}
          fill="none"
          style={{ stroke: 'var(--accent)' }}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
