import { describe, expect, it } from 'vitest';
import { clampToStep, formatSliderValue, parseSliderInput, snapToStep } from './slider';

describe('snapToStep', () => {
  it('leaves a value that already sits on the step', () => {
    expect(snapToStep(1.5, 0, 0.5)).toBe(1.5);
  });

  it('moves a value to the nearer step below', () => {
    expect(snapToStep(0.74, 0, 0.5)).toBe(0.5);
  });

  it('moves a value to the nearer step above', () => {
    expect(snapToStep(0.76, 0, 0.5)).toBe(1);
  });

  it('rounds to whole steps', () => {
    expect(snapToStep(7, 0, 5)).toBe(5);
    expect(snapToStep(8, 0, 5)).toBe(10);
  });

  it('counts steps from a negative minimum', () => {
    expect(snapToStep(0.13, -1, 0.25)).toBe(0.25);
  });

  it('removes floating point noise', () => {
    expect(snapToStep(0.1 + 0.2, 0, 0.1)).toBe(0.3);
  });

  it('rejects a step that is zero or negative', () => {
    expect(() => snapToStep(1, 0, 0)).toThrow(RangeError);
    expect(() => snapToStep(1, 0, -0.5)).toThrow(RangeError);
  });
});

describe('clampToStep', () => {
  it('keeps a value inside the range', () => {
    expect(clampToStep(4.26, 0, 10, 0.25)).toBe(4.25);
  });

  it('raises a value below the minimum', () => {
    expect(clampToStep(-3, 0, 10, 0.5)).toBe(0);
  });

  it('lowers a value above the maximum', () => {
    expect(clampToStep(12, 0, 10, 1)).toBe(10);
  });

  it('keeps the result on the step grid when the maximum is not on it', () => {
    expect(clampToStep(500, 0, 10, 3)).toBe(9);
  });

  it('rejects an inverted range', () => {
    expect(() => clampToStep(1, 10, 0, 1)).toThrow(RangeError);
  });
});

describe('parseSliderInput', () => {
  it('parses a plain number', () => {
    expect(parseSliderInput('5', 0, 10, 1)).toBe(5);
  });

  it('ignores surrounding whitespace', () => {
    expect(parseSliderInput(' 7.5 ', 0, 10, 0.5)).toBe(7.5);
  });

  it('clamps typed values into the range', () => {
    expect(parseSliderInput('-4', 0, 10, 1)).toBe(0);
    expect(parseSliderInput('99', 0, 10, 1)).toBe(10);
  });

  it('snaps typed values to the step', () => {
    expect(parseSliderInput('12.5', 0, 100, 1)).toBe(13);
  });

  it('returns null for empty input', () => {
    expect(parseSliderInput('', 0, 10, 1)).toBeNull();
    expect(parseSliderInput('   ', 0, 10, 1)).toBeNull();
  });

  it('returns null for text that is not a number', () => {
    expect(parseSliderInput('abc', 0, 10, 1)).toBeNull();
    expect(parseSliderInput('1,5', 0, 10, 1)).toBeNull();
  });

  it('returns null for values that are not finite', () => {
    expect(parseSliderInput('Infinity', 0, 10, 1)).toBeNull();
    expect(parseSliderInput('NaN', 0, 10, 1)).toBeNull();
  });
});

describe('formatSliderValue', () => {
  it('shows whole numbers without a decimal part', () => {
    expect(formatSliderValue(3, 1)).toBe('3');
  });

  it('does not strip a trailing zero from a whole number', () => {
    expect(formatSliderValue(10, 1)).toBe('10');
  });

  it('shows exactly the decimals the step needs', () => {
    expect(formatSliderValue(0.3, 0.1)).toBe('0.3');
    expect(formatSliderValue(0.25, 0.05)).toBe('0.25');
  });

  it('drops decimals that are only padding', () => {
    expect(formatSliderValue(2.5, 0.05)).toBe('2.5');
    expect(formatSliderValue(7.5, 0.5)).toBe('7.5');
  });

  it('keeps the sign of a negative value', () => {
    expect(formatSliderValue(-45, 1)).toBe('-45');
  });
});
