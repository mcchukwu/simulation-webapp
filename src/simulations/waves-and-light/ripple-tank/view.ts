import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { PerspectiveCamera } from 'three';
import type { PointerInfo } from '../../../engine/contract';
import type { ViewInsets } from '../../../engine/viewInsets';
import { clamp } from '../../../lib/math';

export const FRAMING_FOV = 42;
export const CLICK_SLOP = 4;
/** Height of the rim and wall used when framing the tank as a box. */
export const TANK_TOP = 0.45;

const ELEVATION = 0.88;
const FILL = 0.95;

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

export interface TankFraming {
  target: Vector3;
  distance: number;
}

export interface PixelBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The default view: from the front, above the tank. */
export function initialDirection(): Vector3 {
  return new Vector3(0, Math.sin(ELEVATION), Math.cos(ELEVATION));
}

function finiteInset(value: number, limit: number): number {
  return clamp(Number.isFinite(value) ? value : 0, 0, limit);
}

/**
 * Places the camera along `direction` so the projected tank box fits inside
 * the free area (the viewport minus HUD insets) with a small margin. The
 * target is shifted along the camera axes so the projected box is centred
 * rather than the tank's world centre; the host's view offset then moves it
 * into the centre of the free area.
 */
export function frameTank(
  size: number,
  width: number,
  height: number,
  insets: ViewInsets,
  direction: Vector3,
): TankFraming {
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

  const dir = direction.clone();
  if (dir.lengthSq() < 1e-8) dir.copy(initialDirection());
  dir.normalize();
  const rightAxis = new Vector3().crossVectors(new Vector3(0, 1, 0), dir);
  if (rightAxis.lengthSq() < 1e-8) rightAxis.set(1, 0, 0);
  rightAxis.normalize();
  const upAxis = new Vector3().crossVectors(dir, rightAxis).normalize();

  const half = size / 2;
  const points = CORNERS.map(([sx, sy, sz]) => {
    const point = new Vector3(sx * half, sy * TANK_TOP, sz * half);
    return { x: point.dot(rightAxis), y: point.dot(upAxis), z: point.dot(dir) };
  });

  let offsetX = 0;
  let offsetY = 0;
  let distance = (size * 2) / tanV;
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

    let needed = half;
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
  };
}

/** The projected tank box in CSS pixels, using the camera's current view offset. */
export function projectedTankBox(
  camera: PerspectiveCamera,
  width: number,
  height: number,
  size: number,
): PixelBox {
  camera.updateMatrixWorld();
  const half = size / 2;
  const box: PixelBox = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const [sx, sy, sz] of CORNERS) {
    const point = new Vector3(sx * half, sy * TANK_TOP, sz * half).project(camera);
    const x = ((point.x + 1) / 2) * width;
    const y = ((1 - point.y) / 2) * height;
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y);
  }
  return box;
}

export interface TankView {
  orbit: OrbitControls;
  frame(width: number, height: number, insets: ViewInsets): void;
  dispose(): void;
}

export function createView(camera: PerspectiveCamera, dom: HTMLElement, size: number): TankView {
  const orbit = new OrbitControls(camera, dom);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.08;
  orbit.enablePan = false;
  orbit.maxPolarAngle = 1.38;

  const direction = initialDirection();
  let framed = false;

  function frame(width: number, height: number, insets: ViewInsets): void {
    if (framed) {
      const current = camera.position.clone().sub(orbit.target);
      if (current.lengthSq() > 1e-8) direction.copy(current.normalize());
    }
    const solved = frameTank(size, width, height, insets, direction);
    orbit.target.copy(solved.target);
    camera.position.copy(solved.target).addScaledVector(direction, solved.distance);
    orbit.minDistance = solved.distance * 0.35;
    orbit.maxDistance = solved.distance * 2.4;
    framed = true;
    orbit.update();
  }

  return {
    orbit,
    frame,
    dispose: () => orbit.dispose(),
  };
}

const raycaster = new Raycaster();
const pointerNdc = new Vector2();
const waterPlane = new Plane(new Vector3(0, 1, 0), 0);

/** Where the pointer ray meets the water, clamped inside the rim. */
export function pointerToTank(
  event: PointerInfo,
  camera: PerspectiveCamera,
  size: number,
  out: Vector3,
): boolean {
  pointerNdc.set(event.ndcX, event.ndcY);
  raycaster.setFromCamera(pointerNdc, camera);
  if (raycaster.ray.intersectPlane(waterPlane, out) === null) return false;
  const limit = size / 2 - 0.35;
  out.x = clamp(out.x, -limit, limit);
  out.z = clamp(out.z, -limit, limit);
  out.y = 0;
  return true;
}

/** True when a press and release stay inside the click slop. */
export function isClick(startX: number, startY: number, endX: number, endY: number): boolean {
  return Math.hypot(endX - startX, endY - startY) <= CLICK_SLOP;
}
