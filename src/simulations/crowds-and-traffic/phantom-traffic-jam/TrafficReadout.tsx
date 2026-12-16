import { SpeedChart } from './SpeedChart';

export interface TrafficReadoutProps {
  speed: number;
  slow: number;
  history: readonly number[];
}

export function TrafficReadout({ speed, slow, history }: TrafficReadoutProps) {
  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-md border border-border/70 px-2.5 py-1.5">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-wide text-muted-foreground uppercase">
            Average speed
          </p>
          <p className="font-display text-xl leading-tight tabular-nums">
            {Math.round(speed)}
            <span className="ml-1 text-xs font-normal text-muted-foreground">km/h</span>
          </p>
        </div>
        <div className="rounded-md border border-border/70 px-2.5 py-1.5">
          <p className="text-[0.6875rem] leading-tight font-semibold tracking-wide text-muted-foreground uppercase">
            Slow cars
          </p>
          <p className="font-display text-xl leading-tight tabular-nums">{slow}</p>
        </div>
      </div>
      <SpeedChart values={history} />
    </div>
  );
}
