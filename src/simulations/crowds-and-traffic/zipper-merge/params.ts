import { clamp } from '../../../lib/math';
import { definition } from './meta';
import { MERGE_EARLY_Z, MERGE_LATE_Z, type MergeParams } from './model';

/** Seconds of deterministic traffic simulated before the first paint and on reset. */
export const WARM_UP_SECONDS = 14;

function defaultNumber(id: string, fallback: number): number {
  const control = definition.controls.find((candidate) => candidate.id === id);
  return control?.kind === 'range' ? control.default : fallback;
}

function defaultBoolean(id: string, fallback: boolean): boolean {
  const control = definition.controls.find((candidate) => candidate.id === id);
  return control?.kind === 'toggle' ? control.default : fallback;
}

export function defaultParams(): MergeParams {
  return {
    flow: defaultNumber('flow', 48),
    mergeAt: defaultNumber('mergeAt', 100),
    takeTurns: defaultBoolean('takeTurns', true),
  };
}

export function clampMergeAt(value: number): number {
  return clamp(Number.isFinite(value) ? value : 100, 0, 100);
}

export function clampFlow(value: number): number {
  return clamp(Number.isFinite(value) ? value : 48, 30, 54);
}

/** Converts a ground z coordinate into the merge-percent parameter. */
export function mergeAtFromZ(z: number): number {
  const t = (z - MERGE_EARLY_Z) / (MERGE_LATE_Z - MERGE_EARLY_Z);
  return clampMergeAt(Math.round(t * 100));
}
