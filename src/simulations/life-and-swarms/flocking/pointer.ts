import { Plane, Raycaster, Vector2, Vector3, type PerspectiveCamera } from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { PointerInfo } from '../../../engine/contract';
import type { Predator } from './model';

const CLICK_SLOP = 4;

export interface PointerToolOptions {
  camera: PerspectiveCamera;
  orbit: OrbitControls;
  limit: number;
  onMove(point: Predator): void;
  onLeave(): void;
  onStartle(point: Predator): void;
}

export interface PointerTool {
  handle(event: PointerInfo): void;
  point(): Predator | null;
}

/** Tracks the pointer on the plane through the flock and turns a click into a startle. */
export function createPointerTool(options: PointerToolOptions): PointerTool {
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const hit = new Vector3();
  const direction = new Vector3();
  const plane = new Plane();
  let pressing = false;
  let pressX = 0;
  let pressY = 0;
  let current: Predator | null = null;

  return {
    handle(event) {
      if (event.type === 'leave' || event.type === 'cancel') {
        pressing = false;
        current = null;
        options.onLeave();
        return;
      }
      if (event.type === 'down') {
        pressing = true;
        pressX = event.x;
        pressY = event.y;
      } else if (event.type === 'move') {
        if (pressing && Math.hypot(event.x - pressX, event.y - pressY) > CLICK_SLOP) {
          pressing = false;
        }
      }
      ndc.set(event.ndcX, event.ndcY);
      raycaster.setFromCamera(ndc, options.camera);
      options.camera.getWorldDirection(direction);
      plane.setFromNormalAndCoplanarPoint(direction, options.orbit.target);
      if (!raycaster.ray.intersectPlane(plane, hit)) return;
      if (hit.length() > options.limit) hit.setLength(options.limit);
      current = { x: hit.x, y: hit.y, z: hit.z };
      options.onMove(current);
      if (event.type === 'up') {
        const click = pressing && Math.hypot(event.x - pressX, event.y - pressY) <= CLICK_SLOP;
        pressing = false;
        if (click) options.onStartle(current);
      }
    },
    point() {
      return current;
    },
  };
}
