import { useCallback, useEffect, useState } from 'react';
import type { SimulationRead } from '../../../engine/contract';
import { CHART_SAMPLES } from './SpeedChart';

const SAMPLE_MS = 125;

function numberField(snapshot: SimulationRead, key: string): number {
  const value = snapshot[key];
  return typeof value === 'number' ? value : 0;
}

export function useTrafficReadout(read: () => SimulationRead) {
  const [state, setState] = useState(() => {
    const snapshot = read();
    const speed = numberField(snapshot, 'averageSpeed');
    const slow = numberField(snapshot, 'slowCars');
    return { speed, slow, history: new Array<number>(CHART_SAMPLES).fill(speed) };
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const snapshot = read();
      const speed = numberField(snapshot, 'averageSpeed');
      const slow = numberField(snapshot, 'slowCars');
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
