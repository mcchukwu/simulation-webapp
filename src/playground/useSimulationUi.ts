import { useEffect, useState } from 'react';
import type { SimUiComponent } from '../engine/contract';
import type { SimulationEntry } from '../content/types';

export type SimulationUiStatus = 'none' | 'loading' | 'ready' | 'failed';

export interface SimulationUiState {
  status: SimulationUiStatus;
  Component: SimUiComponent | null;
}

export function useSimulationUi(entry: SimulationEntry): SimulationUiState {
  const { loadUi } = entry;
  const [state, setState] = useState<SimulationUiState>(() =>
    loadUi ? { status: 'loading', Component: null } : { status: 'none', Component: null },
  );

  useEffect(() => {
    if (!loadUi) {
      return;
    }
    let cancelled = false;
    loadUi().then(
      (Component) => {
        if (!cancelled) {
          setState({ status: 'ready', Component });
        }
      },
      (error: unknown) => {
        console.error('Simulation interface failed to load', error);
        if (!cancelled) {
          setState({ status: 'failed', Component: null });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [loadUi]);

  return state;
}
