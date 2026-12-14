import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { PerspectiveCamera } from 'three';
import type { PointerInfo } from '../../../engine/contract';

export const FRAMING_FOV = 42;
const ELEVATION = 0.88;
const MARGIN = 1.4;

/** Distance at which a square of this size fits both field-of-view axes. */
export function fitDistance(size: number, aspect: number): number {
  const vertical = Math.tan((FRAMING_FOV * Math.PI) / 360);
  return ((size / 2) * MARGIN) / (vertical * Math.max(0.2, Math.min(1, aspect)));
}

export interface TankView {
  orbit: OrbitControls;
  frame(aspect: number): void;
  hasMoved(): boolean;
  dispose(): void;
}

export function createView(camera: PerspectiveCamera, dom: HTMLElement, size: number): TankView {
  const orbit = new OrbitControls(camera, dom);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.08;
  orbit.enablePan = false;
  orbit.autoRotate = true;
  orbit.autoRotateSpeed = 0.35;
  orbit.maxPolarAngle = 1.38;

  let moved = false;
  orbit.addEventListener('start', () => {
    moved = true;
    orbit.autoRotate = false;
  });

  function frame(aspect: number): void {
    const distance = fitDistance(size, Number.isFinite(aspect) && aspect > 0 ? aspect : 1);
    orbit.minDistance = distance * 0.55;
    orbit.maxDistance = distance * 2.4;
    if (moved) return;
    camera.position.set(0, Math.sin(ELEVATION) * distance, Math.cos(ELEVATION) * distance);
    orbit.target.set(0, 0, 0);
    orbit.update();
  }

  return {
    orbit,
    frame,
    hasMoved: () => moved,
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
  out.x = Math.min(Math.max(out.x, -limit), limit);
  out.z = Math.min(Math.max(out.z, -limit), limit);
  out.y = 0;
  return true;
}
