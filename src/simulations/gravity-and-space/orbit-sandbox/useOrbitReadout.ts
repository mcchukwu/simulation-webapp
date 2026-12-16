import { useCallback, useEffect, useState } from 'react';
import type { SimulationRead } from '../../../engine/contract';
import { CHART_SAMPLES, SAMPLE_MS, readOrbitSnapshot } from './readout';

export function useOrbitReadout(read: () => SimulationRead) {
  const [state, setState] = useState(() => {
    const { altitude, speed, period, status } = readOrbitSnapshot(read);
    return {
      altitude,
      speed,
      period,
      status,
      history: new Array<number>(CHART_SAMPLES).fill(speed),
    };
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const { altitude, speed, period, status } = readOrbitSnapshot(read);
      setState((previous) => ({
        altitude,
        speed,
        period,
        status,
        history: [...previous.history.slice(1), speed],
      }));
    }, SAMPLE_MS);
    return () => window.clearInterval(timer);
  }, [read]);

  const clearHistory = useCallback(() => {
    setState((previous) => ({
      ...previous,
      history: new Array<number>(CHART_SAMPLES).fill(previous.speed),
    }));
  }, []);

  return { ...state, clearHistory };
}
