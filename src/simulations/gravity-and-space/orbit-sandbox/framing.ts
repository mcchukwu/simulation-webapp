import type { PerspectiveCamera, Vector3 } from 'three';
import { Vector3 as Vec3 } from 'three';
import type { ViewInsets } from '../../../engine/viewInsets';
import { clamp } from '../../../lib/math';

export const FRAMING_FOV = 42;
/** World radius kept inside the free area: enough room for a low orbit and the cannon. */
export const VIEW_RADIUS = 2.25;
const FILL = 0.92;
const ELEVATION = 1.08;

export function initialDirection(): Vector3 {
  return new Vec3(0, Math.sin(ELEVATION), Math.cos(ELEVATION)).normalize();
}

function finiteInset(value: number, limit: number): number {
  return clamp(Number.isFinite(value) ? value : 0, 0, limit);
}

/** Camera distance that fits a sphere of `radius` in the free area around the HUD. */
export function frameDistance(radius: number, width: number, height: number, insets: ViewInsets) {
  const safeWidth = Math.max(1, Number.isFinite(width) ? width : 1);
  const safeHeight = Math.max(1, Number.isFinite(height) ? height : 1);
  const left = finiteInset(insets.left, safeWidth);
  const right = finiteInset(insets.right, safeWidth);
  const top = finiteInset(insets.top, safeHeight);
  const bottom = finiteInset(insets.bottom, safeHeight);
  const freeWidth = Math.max(safeWidth * 0.2, safeWidth - left - right);
  const freeHeight = Math.max(safeHeight * 0.2, safeHeight - top - bottom);
  const tanV = Math.tan((FRAMING_FOV * Math.PI) / 360);
  const fit = Math.min(freeWidth, freeHeight) * FILL;
  // Exact sphere silhouette rather than the small-angle estimate, so the rim stays clear.
  const distance = (radius * safeHeight) / (tanV * fit);
  return Math.hypot(radius, distance);
}

export interface PixelBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Bounding box in CSS pixels of the circle radius VIEW_RADIUS in the orbital plane. */
export function projectedOrbitBox(
  camera: PerspectiveCamera,
  width: number,
  height: number,
  radius = VIEW_RADIUS,
): PixelBox {
  camera.updateMatrixWorld();
  const box: PixelBox = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  const point = new Vec3();
  for (let index = 0; index < 24; index += 1) {
    const angle = (index / 24) * Math.PI * 2;
    point.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius).project(camera);
    const x = ((point.x + 1) / 2) * width;
    const y = ((1 - point.y) / 2) * height;
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y);
  }
  return box;
}
