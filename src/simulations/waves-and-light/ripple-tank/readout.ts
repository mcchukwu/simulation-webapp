import type { SimulationRead } from '../../../engine/contract';

export const CHART_SAMPLES = 48;
export const SAMPLE_MS = 125;

export interface TankReading {
  frequency: number;
  energy: number;
  drops: number;
}

function numberField(snapshot: SimulationRead, key: string): number {
  const value = snapshot[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function readTankSnapshot(read: () => SimulationRead): TankReading {
  const snapshot = read();
  return {
    frequency: Math.max(0, numberField(snapshot, 'frequency')),
    energy: Math.min(1, Math.max(0, numberField(snapshot, 'energy'))),
    drops: Math.max(0, Math.floor(numberField(snapshot, 'drops'))),
  };
}
