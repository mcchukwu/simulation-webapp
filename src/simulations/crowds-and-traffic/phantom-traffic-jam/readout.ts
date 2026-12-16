import type { SimulationRead } from '../../../engine/contract';

export const CHART_SAMPLES = 48;
export const SAMPLE_MS = 125;

export interface TrafficReading {
  speed: number;
  slow: number;
  cars: number;
}

function numberField(snapshot: SimulationRead, key: string): number {
  const value = snapshot[key];
  return typeof value === 'number' ? value : 0;
}

export function readTrafficSnapshot(read: () => SimulationRead): TrafficReading {
  const snapshot = read();
  return {
    speed: numberField(snapshot, 'averageSpeed'),
    slow: numberField(snapshot, 'slowCars'),
    cars: numberField(snapshot, 'cars'),
  };
}
