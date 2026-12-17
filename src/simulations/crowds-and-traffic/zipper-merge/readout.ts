import type { SimulationRead } from '../../../engine/contract';

export interface MergeReading {
  flow: number;
  delay: number;
  conflicts: number;
  merged: number;
  passed: number;
  mergeAt: number;
  takeTurns: boolean;
}

function numberField(snapshot: SimulationRead, key: string): number {
  const value = snapshot[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function readMergeSnapshot(read: () => SimulationRead): MergeReading {
  const snapshot = read();
  return {
    flow: numberField(snapshot, 'flow'),
    delay: numberField(snapshot, 'delay'),
    conflicts: numberField(snapshot, 'conflicts'),
    merged: numberField(snapshot, 'merged'),
    passed: numberField(snapshot, 'passed'),
    mergeAt: numberField(snapshot, 'mergeAt'),
    takeTurns: snapshot.takeTurns === true,
  };
}

export function mergePointLabel(mergeAt: number): string {
  if (mergeAt <= 35) return 'Early';
  if (mergeAt >= 75) return 'At the cones';
  return 'Mid-way';
}

export function mergePointPhrase(mergeAt: number): string {
  const label = mergePointLabel(mergeAt);
  return label === 'At the cones' ? 'Merge at the cones' : `${label} merge`;
}
