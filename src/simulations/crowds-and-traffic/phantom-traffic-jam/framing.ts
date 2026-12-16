import { Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import type { ViewInsets } from '../../../engine/viewInsets';
import { clamp } from '../../../lib/math';
import { ROAD_RADIUS, ROAD_WIDTH } from './path';

export const FRAMING_FOV = 42;
const HALF_EXTENT = ROAD_RADIUS + ROAD_WIDTH / 2 + 0.3;
const HEIGHT = 0.3;
const FILL = 0.94;
const VIEW_DIRECTION = new Vector3(0, 1, 0.42).normalize();

const CORNERS: readonly [number, number, number][] = [
  [-1, 0, -1],
  [1, 0, -1],
  [-1, 0, 1],
  [1, 0, 1],
  [-1, 1, -1],
  [1, 1, -1],
  [-1, 1, 1],
  [1, 1, 1],
];

export interface LoopFraming {
  target: Vector3;
  distance: number;
  direction: Vector3;
}

export interface PixelBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function finiteInset(value: number, limit: number): number {
  return clamp(Number.isFinite(value) ? value : 0, 0, limit);
}

/** Places the camera above the ring so the road fits the free area left by the HUD. */
export function frameLoop(width: number, height: number, insets: ViewInsets): LoopFraming {
  const safeWidth = Math.max(1, Number.isFinite(width) ? width : 1);
  const safeHeight = Math.max(1, Number.isFinite(height) ? height : 1);
  const left = finiteInset(insets.left, safeWidth);
  const right = finiteInset(insets.right, safeWidth);
  const top = finiteInset(insets.top, safeHeight);
  const bottom = finiteInset(insets.bottom, safeHeight);
  const freeWidth = Math.max(safeWidth * 0.2, safeWidth - left - right);
  const freeHeight = Math.max(safeHeight * 0.2, safeHeight - top - bottom);
  const tanV = Math.tan((FRAMING_FOV * Math.PI) / 360);
  const tanH = tanV * (safeWidth / safeHeight);
  const limitX = (freeWidth / safeWidth) * FILL;
  const limitY = (freeHeight / safeHeight) * FILL;

  const dir = VIEW_DIRECTION.clone();
  const rightAxis = new Vector3().crossVectors(new Vector3(0, 1, 0), dir);
  if (rightAxis.lengthSq() < 1e-8) rightAxis.set(1, 0, 0);
  rightAxis.normalize();
  const upAxis = new Vector3().crossVectors(dir, rightAxis).normalize();

  const points = CORNERS.map(([sx, sy, sz]) => {
    const point = new Vector3(sx * HALF_EXTENT, sy * HEIGHT, sz * HALF_EXTENT);
    return { x: point.dot(rightAxis), y: point.dot(upAxis), z: point.dot(dir) };
  });

  let offsetX = 0;
  let offsetY = 0;
  let distance = (HALF_EXTENT * 4) / tanV;
  for (let iteration = 0; iteration < 24; iteration += 1) {
    let xMin = Infinity;
    let xMax = -Infinity;
    let yMin = Infinity;
    let yMax = -Infinity;
    for (const point of points) {
      const depth = Math.max(distance - point.z, 1e-3);
      const x = (point.x - offsetX) / (depth * tanH);
      const y = (point.y - offsetY) / (depth * tanV);
      xMin = Math.min(xMin, x);
      xMax = Math.max(xMax, x);
      yMin = Math.min(yMin, y);
      yMax = Math.max(yMax, y);
    }
    offsetX += ((xMin + xMax) / 2) * distance * tanH;
    offsetY += ((yMin + yMax) / 2) * distance * tanV;

    let needed = HALF_EXTENT;
    for (const point of points) {
      const horizontal = Math.abs(point.x - offsetX) / (limitX * tanH);
      const vertical = Math.abs(point.y - offsetY) / (limitY * tanV);
      needed = Math.max(needed, point.z + Math.max(horizontal, vertical));
    }
    distance = needed;
  }

  return {
    target: new Vector3().addScaledVector(rightAxis, offsetX).addScaledVector(upAxis, offsetY),
    distance,
    direction: dir,
  };
}

export function projectedLoopBox(
  camera: PerspectiveCamera,
  width: number,
  height: number,
): PixelBox {
  camera.updateMatrixWorld();
  const box: PixelBox = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const [sx, sy, sz] of CORNERS) {
    const point = new Vector3(sx * HALF_EXTENT, sy * HEIGHT, sz * HALF_EXTENT).project(camera);
    const x = ((point.x + 1) / 2) * width;
    const y = ((1 - point.y) / 2) * height;
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y);
  }
  return box;
}
