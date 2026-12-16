import type { SimulationRead } from '../../../engine/contract';
import type { OrbitStatus } from './model';

export const CHART_SAMPLES = 48;
export const SAMPLE_MS = 125;

export interface OrbitReading {
  altitude: number;
  speed: number;
  period: number;
  status: OrbitStatus;
}

function numberField(snapshot: SimulationRead, key: string): number {
  const value = snapshot[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function readOrbitSnapshot(read: () => SimulationRead): OrbitReading {
  const snapshot = read();
  const status =
    snapshot.status === 'escape' ? 'escape' : snapshot.status === 'impact' ? 'impact' : 'orbit';
  return {
    altitude: Math.max(0, numberField(snapshot, 'altitude')),
    speed: Math.max(0, numberField(snapshot, 'speed')),
    period: Math.max(0, numberField(snapshot, 'period')),
    status,
  };
}
