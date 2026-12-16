import { Vector3, type PerspectiveCamera } from 'three';
import type { PointerInfo } from '../../../engine/contract';
import { isClick, pointerToTank } from './view';

export interface DropGesture {
  /** Returns the water point when a press and release stay inside the click slop. */
  handle(event: PointerInfo): { x: number; z: number } | null;
}

export function createDropGesture(camera: PerspectiveCamera, size: number): DropGesture {
  let pressing = false;
  let pressX = 0;
  let pressY = 0;
  const point = new Vector3();

  return {
    handle(event) {
      if (event.type === 'down') {
        pressing = true;
        pressX = event.x;
        pressY = event.y;
        return null;
      }
      if (event.type === 'move') {
        if (pressing && !isClick(pressX, pressY, event.x, event.y)) pressing = false;
        return null;
      }
      if (event.type === 'up') {
        if (!pressing) return null;
        pressing = false;
        if (!isClick(pressX, pressY, event.x, event.y)) return null;
        if (!pointerToTank(event, camera, size, point)) return null;
        return { x: point.x, z: point.z };
      }
      pressing = false;
      return null;
    },
  };
}
