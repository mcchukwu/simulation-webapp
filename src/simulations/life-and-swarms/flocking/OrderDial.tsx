import { clamp } from '../../../lib/math';

const RADIUS = 46;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface OrderDialProps {
  order: number;
  compact?: boolean;
}

export function OrderDial({ order, compact = false }: OrderDialProps) {
  const ratio = clamp(order, 0, 1);
  const percent = Math.round(ratio * 100);
  const size = compact ? 'size-14' : 'size-[132px]';

  return (
    <div
      role="img"
      aria-label={`Flock order ${percent} percent`}
      className={compact ? `${size} relative shrink-0` : `relative mx-auto ${size}`}
    >
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth="8"
          style={{ stroke: 'var(--border)' }}
        />
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - ratio)}
          style={{ stroke: 'var(--accent)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <p
          className={
            compact
              ? 'font-display text-base leading-none tabular-nums'
              : 'font-display text-4xl leading-none tracking-tight tabular-nums'
          }
        >
          {percent}
          <span
            className={
              compact
                ? 'text-[0.625rem] font-normal text-muted-foreground'
                : 'ml-0.5 text-base font-normal text-muted-foreground'
            }
          >
            %
          </span>
        </p>
      </div>
    </div>
  );
}
