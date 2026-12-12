import { describe, expect, it } from 'vitest';
import { MAX_FRAME_DT, advance } from './loop';

describe('advance', () => {
  it('runs one step for an exact fixed step of time', () => {
    expect(advance(0, 1 / 60, 1 / 60, 15)).toEqual({ steps: 1, acc: 0 });
  });

  it('keeps a leftover shorter than the fixed step', () => {
    const result = advance(0, 0.04, 0.05, 15);
    expect(result.steps).toBe(0);
    expect(result.acc).toBeCloseTo(0.04, 10);
  });

  it('carries the remainder into the next frame', () => {
    const first = advance(0, 0.01, 1 / 60, 15);
    expect(first.steps).toBe(0);
    expect(first.acc).toBeCloseTo(0.01, 10);

    const second = advance(first.acc, 0.01, 1 / 60, 15);
    expect(second.steps).toBe(1);
    expect(second.acc).toBeCloseTo(0.02 - 1 / 60, 10);
  });

  it('runs several steps when a frame covers several fixed steps', () => {
    expect(advance(0, 0.1, 0.05, 15)).toEqual({ steps: 2, acc: 0 });
  });

  it('ignores a negative frame time', () => {
    expect(advance(0.02, -0.5, 0.05, 15)).toEqual({ steps: 0, acc: 0.02 });
  });

  it('clamps a long frame to a quarter of a second', () => {
    const result = advance(0, 10, 0.05, 15);
    expect(result.steps).toBe(5);
    expect(result.acc).toBe(0);
    expect(MAX_FRAME_DT).toBe(0.25);
  });

  it('ignores a non-finite frame time', () => {
    expect(advance(0, Number.NaN, 1 / 60, 15)).toEqual({ steps: 0, acc: 0 });
    expect(advance(0, Number.POSITIVE_INFINITY, 1 / 60, 15)).toEqual({ steps: 0, acc: 0 });
  });

  it('ignores a non-finite accumulator', () => {
    expect(advance(Number.NaN, 1 / 60, 1 / 60, 15)).toEqual({ steps: 1, acc: 0 });
    expect(advance(Number.POSITIVE_INFINITY, 1 / 60, 1 / 60, 15)).toEqual({
      steps: 1,
      acc: 0,
    });
  });

  it('drops the backlog when the step cap is reached', () => {
    expect(advance(0.24, 0.25, 1 / 60, 15)).toEqual({ steps: 15, acc: 0 });
  });

  it('rejects a fixed step that is zero or negative', () => {
    expect(() => advance(0, 0.1, 0, 15)).toThrow(RangeError);
    expect(() => advance(0, 0.1, -1 / 60, 15)).toThrow(RangeError);
  });

  it('floors a fractional step cap', () => {
    expect(advance(0, 1, 0.1, 1.5)).toEqual({ steps: 1, acc: 0 });
  });

  it('rejects a step cap below one', () => {
    expect(() => advance(0, 0.1, 1 / 60, 0)).toThrow(RangeError);
  });
});
