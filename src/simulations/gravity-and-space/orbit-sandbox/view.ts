import { Plane, Raycaster, Vector2, Vector3, type PerspectiveCamera } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { PointerInfo } from '../../../engine/contract';
import type { ViewInsets } from '../../../engine/viewInsets';
import { FRAMING_FOV, VIEW_RADIUS, frameDistance, initialDirection } from './framing';

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface OrbitView {
  orbit: OrbitControls;
  frame(width: number, height: number, insets: ViewInsets): void;
  dispose(): void;
}

export function createView(camera: PerspectiveCamera, dom: HTMLElement): OrbitView {
  camera.fov = FRAMING_FOV;
  camera.updateProjectionMatrix();
  const orbit = new OrbitControls(camera, dom);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.08;
  orbit.enablePan = false;
  orbit.minPolarAngle = 0.2;
  orbit.maxPolarAngle = 1.45;

  const direction = initialDirection();
  let framed = false;

  function frame(width: number, height: number, insets: ViewInsets): void {
    if (framed) {
      const current = camera.position.clone().sub(orbit.target);
      if (current.lengthSq() > 1e-8) direction.copy(current.normalize());
    }
    const distance = frameDistance(VIEW_RADIUS, width, height, insets);
    orbit.target.set(0, 0, 0);
    camera.position.copy(orbit.target).addScaledVector(direction, distance);
    orbit.minDistance = distance * 0.55;
    orbit.maxDistance = distance * 1.9;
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
const plane = new Plane(new Vector3(0, 1, 0), 0);
const projected = new Vector3();

/** Where the pointer ray meets the orbital plane, clamped to the visible neighbourhood. */
export function pointerToPlane(
  event: PointerInfo,
  camera: PerspectiveCamera,
  out: Vector3,
): boolean {
  pointerNdc.set(event.ndcX, event.ndcY);
  raycaster.setFromCamera(pointerNdc, camera);
  if (raycaster.ray.intersectPlane(plane, out) === null) return false;
  const r = Math.hypot(out.x, out.z);
  const limit = 8;
  if (r > limit) {
    out.x *= limit / r;
    out.z *= limit / r;
  }
  out.y = 0;
  return true;
}

/** Projects a world point to CSS pixels in the current canvas size. */
export function projectPoint(
  point: Vector3,
  camera: PerspectiveCamera,
  width: number,
  height: number,
  out: ScreenPoint,
): void {
  camera.updateMatrixWorld();
  projected.copy(point).project(camera);
  out.x = ((projected.x + 1) / 2) * width;
  out.y = ((1 - projected.y) / 2) * height;
}
