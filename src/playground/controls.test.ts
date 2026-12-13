import { describe, expect, it } from 'vitest';
import type { ControlSpec } from '../engine/contract';
import { formatPresetParams, initialParams, withPreset } from './controls';

const controls = [
  { kind: 'range', id: 'speed', label: 'Speed', min: 0, max: 4, step: 0.1, default: 1 },
  {
    kind: 'choice',
    id: 'mode',
    label: 'Mode',
    options: [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
    ],
    default: 'a',
  },
  { kind: 'toggle', id: 'glow', label: 'Glow', default: true },
] satisfies ControlSpec[];

describe('initialParams', () => {
  it('uses the declared default for every kind of control', () => {
    expect(initialParams(controls)).toEqual({ speed: 1, mode: 'a', glow: true });
  });

  it('returns an empty object when there are no controls', () => {
    expect(initialParams([])).toEqual({});
  });
});

describe('withPreset', () => {
  it('overlays the preset values without dropping the other controls', () => {
    expect(
      withPreset(
        { speed: 1, mode: 'a', glow: true },
        { id: 'calm', label: 'Calm', params: { mode: 'b', glow: false } },
      ),
    ).toEqual({ speed: 1, mode: 'b', glow: false });
  });
});

describe('formatPresetParams', () => {
  it('shows the ids and values in a compact mono line', () => {
    expect(formatPresetParams({ speed: 2, glow: false, mode: 'slow' })).toBe(
      'speed 2, glow false, mode slow',
    );
  });

  it('returns an empty string for a preset with no values', () => {
    expect(formatPresetParams({})).toBe('');
  });
});
