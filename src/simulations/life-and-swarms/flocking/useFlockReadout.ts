import { useCallback, useEffect, useState } from 'react';
import type { SimulationRead } from '../../../engine/contract';
import { CHART_SAMPLES, SAMPLE_MS, readFlockSnapshot } from './readout';

export function useFlockReadout(read: () => SimulationRead) {
  const [state, setState] = useState(() => {
    const { order, spread, birds } = readFlockSnapshot(read);
    return { order, spread, birds, history: new Array<number>(CHART_SAMPLES).fill(order) };
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const { order, spread, birds } = readFlockSnapshot(read);
      setState((previous) => ({
        order,
        spread,
        birds,
        history: [...previous.history.slice(1), order],
      }));
    }, SAMPLE_MS);
    return () => window.clearInterval(timer);
  }, [read]);

  const clearHistory = useCallback(() => {
    setState((previous) => ({
      ...previous,
      history: new Array<number>(CHART_SAMPLES).fill(previous.order),
    }));
  }, []);

  return { ...state, clearHistory };
}
