import { useCallback, useEffect, useState } from 'react';
import type { SimulationRead } from '../../../engine/contract';
import { CHART_SAMPLES, SAMPLE_MS, readTrafficSnapshot } from './readout';

export function useTrafficReadout(read: () => SimulationRead) {
  const [state, setState] = useState(() => {
    const { speed, slow } = readTrafficSnapshot(read);
    return { speed, slow, history: new Array<number>(CHART_SAMPLES).fill(speed) };
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const { speed, slow } = readTrafficSnapshot(read);
      setState((previous) => ({
        speed,
        slow,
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
