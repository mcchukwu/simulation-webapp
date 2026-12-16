import { useEffect, useRef, useState } from 'react';
import type { SimulationRead } from '../engine/contract';

export interface SimulationReadoutOptions {
  /** Samples per second. Defaults to 5, slow enough for charts and bubbles. */
  hz?: number;
  enabled?: boolean;
}

/** Polls a simulation's read() snapshot for custom readouts and charts. */
export function useSimulationReadout(
  read: () => SimulationRead,
  { hz = 5, enabled = true }: SimulationReadoutOptions = {},
): SimulationRead {
  const readRef = useRef(read);
  const [value, setValue] = useState<SimulationRead>({});

  useEffect(() => {
    readRef.current = read;
  }, [read]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const tick = () => setValue({ ...readRef.current() });
    tick();
    const timer = window.setInterval(tick, 1000 / Math.max(1, hz));
    return () => window.clearInterval(timer);
  }, [enabled, hz]);

  return value;
}
