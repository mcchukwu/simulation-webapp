import { clamp } from '../lib/math';

/** Remove floating point noise from a value that is meant to sit on a step. */
function roundToPrecision(value: number): number {
  return Number(value.toPrecision(12));
}

/**
 * Round a value to the nearest step, counting steps from `min`.
 * The value does not have to be inside a range; see `clampToStep`.
 */
export function snapToStep(value: number, min: number, step: number): number {
  if (!Number.isFinite(step) || step <= 0) {
    throw new RangeError(`slider: step (${step}) must be a positive number`);
  }

  return roundToPrecision(min + Math.round((value - min) / step) * step);
}

/** Snap to the step grid, then keep the result inside the inclusive range. */
export function clampToStep(value: number, min: number, max: number, step: number): number {
  const clamped = clamp(value, min, max);
  return clamp(snapToStep(clamped, min, step), min, max);
}

/**
 * Turn typed text into a slider value. Returns null when the text is empty,
 * not a number, or not finite, so the caller can restore the previous value.
 */
export function parseSliderInput(
  text: string,
  min: number,
  max: number,
  step: number,
): number | null {
  const trimmed = text.trim();
  if (trimmed === '') {
    return null;
  }

  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    return null;
  }

  return clampToStep(value, min, max, step);
}

/** How many decimal places the step needs, capped so the box stays readable. */
function decimalsFor(step: number): number {
  let decimals = 0;
  let scaled = step;

  while (decimals < 6 && Math.abs(scaled - Math.round(scaled)) > 1e-9) {
    scaled *= 10;
    decimals += 1;
  }

  return decimals;
}

/** Format a value for the number box without trailing padding or float noise. */
export function formatSliderValue(value: number, step: number): string {
  const fixed = value.toFixed(decimalsFor(step));
  if (!fixed.includes('.')) {
    return fixed;
  }

  return fixed.replace(/0+$/, '').replace(/\.$/, '');
}
