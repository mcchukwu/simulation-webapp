import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import type { PointerInfo } from '../../../engine/contract';
import type { ViewInsets } from '../../../engine/viewInsets';
import { FRAMING_FOV, frameLoop } from './framing';

export const CLICK_SLOP = 4;

const ground = new Plane(new Vector3(0, 1, 0), 0);
const raycaster = new Raycaster();
const pointer = new Vector2();

export interface LoopView {
  frame(width: number, height: number, insets: ViewInsets): void;
  pick(event: PointerInfo, out: Vector3): boolean;
  dispose(): void;
}

export function createLoopView(camera: PerspectiveCamera): LoopView {
  camera.fov = FRAMING_FOV;
  camera.up.set(0, 1, 0);
  camera.updateProjectionMatrix();

  return {
    frame(width: number, height: number, insets: ViewInsets) {
      const solved = frameLoop(width, height, insets);
      camera.position.copy(solved.target).addScaledVector(solved.direction, solved.distance);
      camera.lookAt(solved.target);
      camera.updateMatrixWorld();
    },
    pick(event: PointerInfo, out: Vector3) {
      pointer.set(event.ndcX, event.ndcY);
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(ground, out) === null) return false;
      out.y = 0;
      return true;
    },
    dispose() {},
  };
}

export function isClick(startX: number, startY: number, endX: number, endY: number): boolean {
  return Math.hypot(endX - startX, endY - startY) <= CLICK_SLOP;
}
