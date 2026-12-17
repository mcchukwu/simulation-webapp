import { Plane, Raycaster, Vector2, Vector3, type PerspectiveCamera } from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { PointerInfo } from '../../../engine/contract';
import type { Predator } from './model';

export interface PointerToolOptions {
  camera: PerspectiveCamera;
  orbit: OrbitControls;
  limit: number;
  onMove(point: Predator): void;
  onLeave(): void;
}

export interface PointerTool {
  handle(event: PointerInfo): void;
  /** Re-projects the last pointer position every frame so the marker stays under the hand. */
  update(): void;
  point(): Predator | null;
}

/** Tracks the pointer on the plane through the flock. */
export function createPointerTool(options: PointerToolOptions): PointerTool {
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const hit = new Vector3();
  const direction = new Vector3();
  const plane = new Plane();
  let active = false;
  let ndcX = 0;
  let ndcY = 0;
  let lastType = '';
  let current: Predator | null = null;

  function project(): void {
    if (!active) return;
    ndc.set(ndcX, ndcY);
    raycaster.setFromCamera(ndc, options.camera);
    options.camera.getWorldDirection(direction);
    plane.setFromNormalAndCoplanarPoint(direction, options.orbit.target);
    if (!raycaster.ray.intersectPlane(plane, hit)) return;
    if (hit.length() > options.limit) hit.setLength(options.limit);
    if (current === null) current = { x: hit.x, y: hit.y, z: hit.z };
    else {
      current.x = hit.x;
      current.y = hit.y;
      current.z = hit.z;
    }
    options.onMove(current);
  }

  return {
    handle(event) {
      if (event.type === 'leave' || event.type === 'cancel') {
        // A lifted finger leaves the canvas too; keep its marker where it rested.
        if (lastType === 'touch') return;
        active = false;
        current = null;
        options.onLeave();
        return;
      }
      lastType = event.pointerType ?? '';
      active = true;
      ndcX = event.ndcX;
      ndcY = event.ndcY;
      project();
    },
    update() {
      project();
    },
    point() {
      return current;
    },
  };
}
