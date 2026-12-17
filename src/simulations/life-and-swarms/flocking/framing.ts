import type { ViewInsets } from '../../../engine/viewInsets';
import { clamp } from '../../../lib/math';
import { START_RADIUS } from './tuning';

export const FRAMING_FOV = 50;
const FILL = 0.92;

/** The seeded ball and the flock it spreads into both fit with room to turn. */
export function framingRadius(aspect: number): number {
  return START_RADIUS + (aspect < 1 ? 10 : 8);
}

/** Distance at which a sphere of this radius fits the narrower field of view. */
export function framingDistance(fovDegrees: number, aspect: number, radius: number): number {
  const vertical = (fovDegrees * Math.PI) / 360;
  const horizontal = Math.atan(Math.tan(vertical) * aspect);
  return radius / Math.sin(Math.min(vertical, horizontal));
}

/** Distance that fits the flock sphere in the free area left by the HUD. */
export function framingDistanceInArea(
  fovDegrees: number,
  width: number,
  height: number,
  insets: ViewInsets,
  radius: number,
): number {
  const safeWidth = Math.max(1, Number.isFinite(width) ? width : 1);
  const safeHeight = Math.max(1, Number.isFinite(height) ? height : 1);
  const inset = (value: number, limit: number) =>
    clamp(Number.isFinite(value) ? value : 0, 0, limit);
  const left = inset(insets.left, safeWidth);
  const right = inset(insets.right, safeWidth);
  const top = inset(insets.top, safeHeight);
  const bottom = inset(insets.bottom, safeHeight);
  const freeWidth = Math.max(safeWidth * 0.2, safeWidth - left - right);
  const freeHeight = Math.max(safeHeight * 0.2, safeHeight - top - bottom);
  const tanV = Math.tan((fovDegrees * Math.PI) / 360);
  const fit = Math.min(freeWidth, freeHeight) * FILL;
  return Math.hypot(radius, (radius * safeHeight) / (tanV * fit));
}
