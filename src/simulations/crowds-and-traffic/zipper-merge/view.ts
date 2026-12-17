import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import type { PointerInfo } from '../../../engine/contract';
import type { ViewInsets } from '../../../engine/viewInsets';
import { FRAMING_FOV, frameRoad } from './framing';

export const CLICK_SLOP = 5;

const ground = new Plane(new Vector3(0, 1, 0), 0);
const raycaster = new Raycaster();
const pointer = new Vector2();
const projected = new Vector3();

export interface RoadView {
  frame(width: number, height: number, insets: ViewInsets): void;
  pick(event: PointerInfo, out: Vector3): boolean;
  screenPoint(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    out: { x: number; y: number },
  ): void;
  dispose(): void;
}

export function createRoadView(camera: PerspectiveCamera): RoadView {
  camera.fov = FRAMING_FOV;
  camera.up.set(0, 1, 0);
  camera.updateProjectionMatrix();

  return {
    frame(width, height, insets) {
      const solved = frameRoad(width, height, insets);
      camera.position.copy(solved.target).addScaledVector(solved.direction, solved.distance);
      camera.lookAt(solved.target);
      camera.updateMatrixWorld();
    },
    pick(event, out) {
      pointer.set(event.ndcX, event.ndcY);
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(ground, out) === null) return false;
      out.y = 0;
      return true;
    },
    screenPoint(x, y, z, width, height, out) {
      camera.updateMatrixWorld();
      projected.set(x, y, z).project(camera);
      out.x = ((projected.x + 1) / 2) * width;
      out.y = ((1 - projected.y) / 2) * height;
    },
    dispose() {},
  };
}

export function isClick(startX: number, startY: number, endX: number, endY: number): boolean {
  return Math.hypot(endX - startX, endY - startY) <= CLICK_SLOP;
}
