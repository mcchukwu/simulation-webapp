import { TOUCH, Vector3, type PerspectiveCamera } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { ViewInsets } from '../../../engine/viewInsets';
import { FRAMING_FOV, framingDistance, framingDistanceInArea, framingRadius } from './framing';
import type { FlockState } from './model';

const VIEW_DIRECTION = new Vector3(0.6, -1, 0.32).normalize();
const centre = new Vector3();

export function setCameraFrame(
  camera: PerspectiveCamera,
  orbit: OrbitControls,
  width?: number,
  height?: number,
  insets?: ViewInsets,
): void {
  const radius = framingRadius(camera.aspect);
  const distance =
    width !== undefined && height !== undefined && insets !== undefined
      ? framingDistanceInArea(FRAMING_FOV, width, height, insets, radius)
      : framingDistance(camera.fov, camera.aspect, radius);
  camera.position.copy(orbit.target).addScaledVector(VIEW_DIRECTION, distance);
  orbit.update();
}

export interface FlockView {
  orbit: OrbitControls;
  frame(width: number, height: number, insets: ViewInsets): void;
  recentre(state: FlockState, count: number): void;
  follow(state: FlockState, count: number, dt: number): void;
  dispose(): void;
}

export function createView(camera: PerspectiveCamera, dom: HTMLElement): FlockView {
  camera.up.set(0, 1, 0);
  const orbit = new OrbitControls(camera, dom);
  orbit.target.set(0, 0, 0);
  orbit.enableDamping = true;
  orbit.enablePan = false;
  orbit.autoRotate = true;
  orbit.autoRotateSpeed = 0.45;
  orbit.minDistance = 18;
  orbit.maxDistance = 170;
  // One finger guides the flock marker; two fingers pinch and turn the view.
  orbit.touches.ONE = TOUCH.PAN;
  orbit.touches.TWO = TOUCH.DOLLY_ROTATE;
  let userMoved = false;
  orbit.addEventListener('start', () => {
    userMoved = true;
  });

  return {
    orbit,
    frame(width, height, insets) {
      if (userMoved) return;
      setCameraFrame(camera, orbit, width, height, insets);
    },
    recentre(state, count) {
      recentreView(orbit, camera, state, count);
    },
    follow(state, count, dt) {
      followFlock(orbit, camera, state, count, dt);
    },
    dispose() {
      orbit.dispose();
    },
  };
}

function flockCentre(state: FlockState, count: number, out: Vector3): Vector3 {
  if (count === 0) return out.set(0, 0, 0);
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let index = 0; index < count; index += 1) {
    cx += state.positions[index * 3]!;
    cy += state.positions[index * 3 + 1]!;
    cz += state.positions[index * 3 + 2]!;
  }
  return out.set(cx / count, cy / count, cz / count);
}

function translateView(
  orbit: OrbitControls,
  camera: PerspectiveCamera,
  dx: number,
  dy: number,
  dz: number,
): void {
  orbit.target.x += dx;
  orbit.target.y += dy;
  orbit.target.z += dz;
  camera.position.x += dx;
  camera.position.y += dy;
  camera.position.z += dz;
}

/** Keep the moving flock in frame without taking the camera away from the visitor. */
export function followFlock(
  orbit: OrbitControls,
  camera: PerspectiveCamera,
  state: FlockState,
  count: number,
  dt: number,
): void {
  if (count === 0) return;
  flockCentre(state, count, centre);
  const blend = 1 - Math.exp(-Math.max(0, dt) * 1.5);
  translateView(
    orbit,
    camera,
    (centre.x - orbit.target.x) * blend,
    (centre.y - orbit.target.y) * blend,
    (centre.z - orbit.target.z) * blend,
  );
}

/** Put a freshly seeded flock back in the middle of the current view. */
export function recentreView(
  orbit: OrbitControls,
  camera: PerspectiveCamera,
  state: FlockState,
  count: number,
): void {
  flockCentre(state, count, centre);
  translateView(
    orbit,
    camera,
    centre.x - orbit.target.x,
    centre.y - orbit.target.y,
    centre.z - orbit.target.z,
  );
}
