import type { SimulationRead } from '../../../engine/contract';

export const CHART_SAMPLES = 48;
export const SAMPLE_MS = 125;

export interface FlockReading {
  order: number;
  spread: number;
  birds: number;
}

function numberField(snapshot: SimulationRead, key: string): number {
  const value = snapshot[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function readFlockSnapshot(read: () => SimulationRead): FlockReading {
  const snapshot = read();
  return {
    order: Math.min(1, Math.max(0, numberField(snapshot, 'order'))),
    spread: Math.max(0, numberField(snapshot, 'spread')),
    birds: Math.max(0, Math.floor(numberField(snapshot, 'birds'))),
  };
}
