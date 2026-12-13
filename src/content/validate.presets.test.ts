import { describe, expect, it } from 'vitest';
import type { SimulationMetadata } from './types';
import { knownCategories, makeMetadata, makeSimulation, text } from './validate.fixtures';
import { simulationProblems } from './validate';

function problemsFor(presets: unknown): string[] {
  const definition = { ...makeMetadata(), presets } as unknown as SimulationMetadata;
  return simulationProblems([makeSimulation({ definition })], knownCategories);
}

const choiceAndToggle = [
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
] as const;

describe('preset problems', () => {
  it('accepts a preset that names known controls with valid values', () => {
    expect(problemsFor([{ id: 'fast', label: 'Fast', params: { speed: 3 } }])).toEqual([]);
  });

  it('accepts choice and toggle values', () => {
    const definition = {
      ...makeMetadata(),
      controls: [...makeMetadata().controls, ...choiceAndToggle],
      presets: [{ id: 'calm', label: 'Calm', params: { mode: 'b', glow: false } }],
    } as unknown as SimulationMetadata;
    expect(simulationProblems([makeSimulation({ definition })], knownCategories)).toEqual([]);
  });

  it('rejects presets that are not a list', () => {
    expect(text(problemsFor('fast'))).toContain('chaos/lorenz: presets must be a list');
  });

  it('rejects a blank preset id and label', () => {
    expect(text(problemsFor([{ id: ' ', label: '', params: { speed: 2 } }]))).toContain(
      'chaos/lorenz: preset " ": id must not be empty',
    );
    expect(text(problemsFor([{ id: 'fast', label: ' ', params: { speed: 2 } }]))).toContain(
      'chaos/lorenz: preset "fast": label must not be empty',
    );
  });

  it('rejects duplicate preset ids', () => {
    const preset = { id: 'fast', label: 'Fast', params: { speed: 3 } };
    expect(text(problemsFor([preset, preset]))).toContain(
      'chaos/lorenz: preset "fast": id appears more than once',
    );
  });

  it('rejects params that are not an object', () => {
    expect(text(problemsFor([{ id: 'fast', label: 'Fast', params: 'speed' }]))).toContain(
      'chaos/lorenz: preset "fast": params must be an object',
    );
  });

  it('rejects an empty params object', () => {
    expect(text(problemsFor([{ id: 'fast', label: 'Fast', params: {} }]))).toContain(
      'chaos/lorenz: preset "fast": params must contain at least one value',
    );
  });

  it('rejects a value for an unknown control', () => {
    expect(text(problemsFor([{ id: 'fast', label: 'Fast', params: { boop: 1 } }]))).toContain(
      'chaos/lorenz: preset "fast": unknown control "boop"',
    );
  });

  it('rejects a number outside the control range', () => {
    expect(text(problemsFor([{ id: 'fast', label: 'Fast', params: { speed: 5 } }]))).toContain(
      'chaos/lorenz: preset "fast": control "speed" value 5 is outside 0.1 to 4',
    );
  });

  it('rejects a non-finite number', () => {
    expect(
      text(problemsFor([{ id: 'fast', label: 'Fast', params: { speed: Number.NaN } }])),
    ).toContain('chaos/lorenz: preset "fast": control "speed" value must be a finite number');
  });

  it('rejects a choice value that is not an option', () => {
    const definition = {
      ...makeMetadata(),
      controls: [...makeMetadata().controls, ...choiceAndToggle],
      presets: [{ id: 'calm', label: 'Calm', params: { mode: 'c' } }],
    } as unknown as SimulationMetadata;
    expect(text(simulationProblems([makeSimulation({ definition })], knownCategories))).toContain(
      'chaos/lorenz: preset "calm": control "mode" value "c" is not one of the options',
    );
  });

  it('rejects a toggle value that is not boolean', () => {
    const definition = {
      ...makeMetadata(),
      controls: [...makeMetadata().controls, ...choiceAndToggle],
      presets: [{ id: 'calm', label: 'Calm', params: { glow: 1 } }],
    } as unknown as SimulationMetadata;
    expect(text(simulationProblems([makeSimulation({ definition })], knownCategories))).toContain(
      'chaos/lorenz: preset "calm": control "glow" value must be true or false',
    );
  });
});
