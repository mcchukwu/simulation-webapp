import type { ViewInsets } from '../../../engine/viewInsets';
import { clamp } from '../../../lib/math';

export const FRAMING_FOV = 45;
export const NARROW_RADIUS = 36;
export const WIDE_RADIUS = 28;
const FILL = 0.92;

/** Tablets and square windows get the wider sphere; wide desktops keep the closer frame. */
export const NARROW_ASPECT_LIMIT = 1.5;

export function framingRadius(aspect: number): number {
  return aspect < NARROW_ASPECT_LIMIT ? NARROW_RADIUS : WIDE_RADIUS;
}

/** Distance at which a sphere fits the narrower field of view. */
export function framingDistance(fovDegrees: number, aspect: number, radius: number): number {
  const vertical = (fovDegrees * Math.PI) / 360;
  const horizontal = Math.atan(Math.tan(vertical) * aspect);
  return radius / Math.sin(Math.min(vertical, horizontal));
}

/** Distance that fits a sphere in the free area left by the HUD panels. */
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
