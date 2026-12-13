import type { ControlSpec, ParamValue, Preset } from '../engine/contract';

/** The value each control starts with in the dock. */
export function initialParams(controls: readonly ControlSpec[]): Record<string, ParamValue> {
  const values: Record<string, ParamValue> = {};
  for (const control of controls) {
    values[control.id] = control.default;
  }
  return values;
}

/** Overlays a preset on the current values, leaving controls it does not name alone. */
export function withPreset(
  values: Record<string, ParamValue>,
  preset: Preset,
): Record<string, ParamValue> {
  return { ...values, ...preset.params };
}

/** A compact, code-like summary for the preset row. */
export function formatPresetParams(params: Record<string, ParamValue>): string {
  return Object.entries(params)
    .map(([id, value]) => `${id} ${String(value)}`)
    .join(', ');
}
