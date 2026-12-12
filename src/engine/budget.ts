/** The most pixels the renderer may draw, at any window size. */
export const MAX_RENDER_PIXELS = 2_500_000;

/**
 * Chooses the device pixel ratio for a canvas of the given CSS size.
 *
 * The result never exceeds the requested ratio, and never makes the drawing
 * buffer larger than the pixel budget. A 4K screen therefore renders below CSS
 * resolution and is scaled up by the browser.
 */
export function pixelRatioFor(
  cssWidth: number,
  cssHeight: number,
  requestedRatio: number,
  maxPixels = MAX_RENDER_PIXELS,
): number {
  if (!(cssWidth > 0) || !(cssHeight > 0)) {
    throw new RangeError('canvas size must be positive');
  }
  if (!(requestedRatio > 0)) {
    throw new RangeError('requested ratio must be positive');
  }
  if (!(maxPixels > 0)) {
    throw new RangeError('pixel budget must be positive');
  }

  const budgetRatio = Math.sqrt(maxPixels / (cssWidth * cssHeight));
  return Math.min(requestedRatio, budgetRatio);
}
