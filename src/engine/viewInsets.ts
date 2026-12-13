/** Space covered by the HUD, in CSS pixels from each edge of the stage. */
export interface ViewInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ViewOffset {
  /** Positive moves the subject left, out from under a right dock. */
  x: number;
  /** Positive moves the subject up, out from under a bottom sheet. */
  y: number;
}

function finite(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

/**
 * Shifts the camera target to the centre of the area the HUD leaves free.
 * Insets are clamped to the canvas, so a bad measurement never inverts the view.
 */
export function viewOffsetFor(width: number, height: number, insets: ViewInsets): ViewOffset {
  if (!(width > 0) || !(height > 0)) {
    return { x: 0, y: 0 };
  }

  const left = Math.min(Math.max(finite(insets.left), 0), width);
  const right = Math.min(Math.max(finite(insets.right), 0), width);
  const top = Math.min(Math.max(finite(insets.top), 0), height);
  const bottom = Math.min(Math.max(finite(insets.bottom), 0), height);

  const freeWidth = width - left - right;
  const freeHeight = height - top - bottom;

  return {
    x: freeWidth > 0 ? (right - left) / 2 : 0,
    y: freeHeight > 0 ? (bottom - top) / 2 : 0,
  };
}
