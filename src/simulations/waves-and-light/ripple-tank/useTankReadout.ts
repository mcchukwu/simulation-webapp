import { useCallback, useEffect, useState } from 'react';
import type { SimulationRead } from '../../../engine/contract';
import { CHART_SAMPLES, SAMPLE_MS, readTankSnapshot } from './readout';

export function useTankReadout(read: () => SimulationRead) {
  const [state, setState] = useState(() => {
    const { frequency, energy, drops } = readTankSnapshot(read);
    return { frequency, energy, drops, history: new Array<number>(CHART_SAMPLES).fill(energy) };
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const { frequency, energy, drops } = readTankSnapshot(read);
      setState((previous) => ({
        frequency,
        energy,
        drops,
        history: [...previous.history.slice(1), energy],
      }));
    }, SAMPLE_MS);
    return () => window.clearInterval(timer);
  }, [read]);

  const clearHistory = useCallback(() => {
    setState((previous) => ({
      ...previous,
      history: new Array<number>(CHART_SAMPLES).fill(previous.energy),
    }));
  }, []);

  return { ...state, clearHistory };
}
