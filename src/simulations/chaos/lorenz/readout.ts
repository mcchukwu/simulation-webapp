import type { SimulationRead } from '../../../engine/contract';
import type { LorenzRegime } from './model';

export const CHART_SAMPLES = 48;
export const SAMPLE_MS = 125;
export const SPREAD_SCALE = 60;

export interface LorenzReading {
  spread: number;
  flow: number;
  regime: LorenzRegime;
}

function numberField(snapshot: SimulationRead, key: string): number {
  const value = snapshot[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function readLorenzSnapshot(read: () => SimulationRead): LorenzReading {
  const snapshot = read();
  const regime =
    snapshot.regime === 'origin' || snapshot.regime === 'chaos' ? snapshot.regime : 'settling';
  return {
    spread: Math.max(0, numberField(snapshot, 'spread')),
    flow: Math.max(0, numberField(snapshot, 'flow')),
    regime,
  };
}
