import { describe, expect, it } from 'vitest';
import type { SimulationMetadata } from './types';
import { knownCategories, makeMetadata, makeSimulation, text } from './validate.fixtures';
import { simulationProblems } from './validate';

function problemsFor(controls: unknown): string[] {
  const definition = { ...makeMetadata(), controls } as unknown as SimulationMetadata;
  return simulationProblems([makeSimulation({ definition })], knownCategories);
}

describe('control problems', () => {
  it('rejects controls that are not a list', () => {
    expect(text(problemsFor('speed'))).toContain('chaos/lorenz: controls must be a list');
  });

  it('rejects a range whose minimum is not below its maximum', () => {
    const controls = [
      { kind: 'range', id: 'speed', label: 'Speed', min: 4, max: 4, step: 0.1, default: 4 },
    ];
    expect(text(problemsFor(controls))).toContain(
      'chaos/lorenz: control "speed": range min 4 must be below max 4',
    );
  });

  it('rejects a range default outside its bounds', () => {
    const controls = [
      { kind: 'range', id: 'speed', label: 'Speed', min: 0, max: 4, step: 0.1, default: 5 },
    ];
    expect(text(problemsFor(controls))).toContain(
      'chaos/lorenz: control "speed": default 5 is outside 0 to 4',
    );
  });

  it('rejects a range step that is not positive', () => {
    const controls = [
      { kind: 'range', id: 'speed', label: 'Speed', min: 0, max: 4, step: 0, default: 1 },
    ];
    expect(text(problemsFor(controls))).toContain(
      'chaos/lorenz: control "speed": step 0 must be positive',
    );
  });

  it('rejects a range with a non-finite bound', () => {
    const controls = [
      {
        kind: 'range',
        id: 'speed',
        label: 'Speed',
        min: Number.NaN,
        max: 4,
        step: 0.1,
        default: 1,
      },
    ];
    expect(text(problemsFor(controls))).toContain(
      'chaos/lorenz: control "speed": range values must be finite',
    );
  });

  it('rejects a choice default that is not an option', () => {
    const controls = [
      {
        kind: 'choice',
        id: 'mode',
        label: 'Mode',
        options: [
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ],
        default: 'c',
      },
    ];
    expect(text(problemsFor(controls))).toContain(
      'chaos/lorenz: control "mode": default "c" is not one of the options',
    );
  });

  it('rejects a choice with no options', () => {
    const controls = [{ kind: 'choice', id: 'mode', label: 'Mode', options: [], default: 'a' }];
    expect(text(problemsFor(controls))).toContain(
      'chaos/lorenz: control "mode": options must be a non-empty list',
    );
  });

  it('rejects choice options that are not a list', () => {
    const controls = [{ kind: 'choice', id: 'mode', label: 'Mode', options: 'a,b', default: 'a' }];
    expect(text(problemsFor(controls))).toContain(
      'chaos/lorenz: control "mode": options must be a non-empty list',
    );
  });

  it('rejects duplicate choice values', () => {
    const controls = [
      {
        kind: 'choice',
        id: 'mode',
        label: 'Mode',
        options: [
          { value: 'a', label: 'A' },
          { value: 'a', label: 'A again' },
        ],
        default: 'a',
      },
    ];
    expect(text(problemsFor(controls))).toContain(
      'chaos/lorenz: control "mode": option value "a" appears more than once',
    );
  });

  it('rejects a toggle default that is not a boolean', () => {
    const controls = [{ kind: 'toggle', id: 'on', label: 'On', default: 'yes' }];
    expect(text(problemsFor(controls))).toContain(
      'chaos/lorenz: control "on": default must be true or false',
    );
  });

  it('rejects duplicate control ids', () => {
    const controls = [
      { kind: 'toggle', id: 'on', label: 'On', default: true },
      { kind: 'toggle', id: 'on', label: 'On again', default: false },
    ];
    expect(text(problemsFor(controls))).toContain(
      'chaos/lorenz: control "on": duplicate control id "on"',
    );
  });

  it('rejects an empty control label', () => {
    const controls = [{ kind: 'toggle', id: 'on', label: ' ', default: true }];
    expect(text(problemsFor(controls))).toContain(
      'chaos/lorenz: control "on": label must not be empty',
    );
  });

  it('accepts choice and toggle controls', () => {
    const controls = [
      {
        kind: 'choice',
        id: 'mode',
        label: 'Mode',
        options: [
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ],
        default: 'b',
      },
      { kind: 'toggle', id: 'trails', label: 'Trails', default: true },
    ];
    expect(problemsFor(controls)).toEqual([]);
  });
});
