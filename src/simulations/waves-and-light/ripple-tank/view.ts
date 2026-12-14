import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { PerspectiveCamera } from 'three';
import type { PointerInfo } from '../../../engine/contract';
import type { ViewInsets } from '../../../engine/viewInsets';
import { clamp } from '../../../lib/math';
import { frameTank, initialDirection } from './framing';

export const CLICK_SLOP = 4;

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
