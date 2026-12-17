import { useCallback, useEffect, useState } from 'react';
import type { SimulationRead } from '../../../engine/contract';
import { CHART_SAMPLES, SAMPLE_MS, readLorenzSnapshot } from './readout';

export function useLorenzReadout(read: () => SimulationRead) {
  const [state, setState] = useState(() => {
    const { spread, flow, regime } = readLorenzSnapshot(read);
    return { spread, flow, regime, history: new Array<number>(CHART_SAMPLES).fill(spread) };
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const { spread, flow, regime } = readLorenzSnapshot(read);
      setState((previous) => ({
        spread,
        flow,
        regime,
        history: [...previous.history.slice(1), spread],
      }));
    }, SAMPLE_MS);
    return () => window.clearInterval(timer);
  }, [read]);

  const clearHistory = useCallback(() => {
    setState((previous) => ({
      ...previous,
      history: new Array<number>(CHART_SAMPLES).fill(previous.spread),
    }));
  }, []);

  return { ...state, clearHistory };
}
