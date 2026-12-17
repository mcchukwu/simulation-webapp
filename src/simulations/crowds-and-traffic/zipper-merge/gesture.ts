import { Vector3 } from 'three';
import type { PointerInfo } from '../../../engine/contract';
import type { MergeParams, MergeState } from './model';
import { clampMergeAt, mergeAtFromZ } from './params';
import { CAR_PICK_RADIUS, CLOSING_LANE_X, carSceneX, handleZ, TAPER_HANDLE_RADIUS } from './path';
import { isClick, type RoadView } from './view';

export interface GestureInputs {
  state: MergeState;
  getParams(): MergeParams;
  mergePoint(): number;
  getSize(): { width: number; height: number };
  view: RoadView;
  onMergeAt(value: number): void;
  onWave(targetId?: number): void;
}

export interface MergeGesture {
  pointer(event: PointerInfo): void;
}

export function createMergeGesture(inputs: GestureInputs): MergeGesture {
  const hit = new Vector3();
  const screen = { x: 0, y: 0 };
  let pressing = false;
  let pressX = 0;
  let pressY = 0;
  let dragging = false;
  let dragOffset = 0;

  function carAtScreen(px: number, py: number): number {
    const { width, height } = inputs.getSize();
    const state = inputs.state;
    let nearest = -1;
    let best = CAR_PICK_RADIUS;
    for (let index = 0; index < state.count; index += 1) {
      const x = carSceneX(state.lanes[index]!, state.laneMix[index]!);
      inputs.view.screenPoint(x, 0.6, state.z[index]!, width, height, screen);
      const distance = Math.hypot(screen.x - px, screen.y - py);
      if (distance <= best) {
        best = distance;
        nearest = index;
      }
    }
    return nearest;
  }

  return {
    pointer(event) {
      const { width, height } = inputs.getSize();
      if (event.type === 'down') {
        const mergePoint = inputs.mergePoint();
        if (inputs.view.pick(event, hit)) {
          inputs.view.screenPoint(CLOSING_LANE_X, 0.1, handleZ(mergePoint), width, height, screen);
          if (Math.hypot(event.x - screen.x, event.y - screen.y) <= TAPER_HANDLE_RADIUS) {
            dragging = true;
            dragOffset = mergePoint - hit.z;
            pressing = false;
            return;
          }
        }
        pressing = true;
        pressX = event.x;
        pressY = event.y;
        return;
      }
      if (event.type === 'move') {
        if (dragging) {
          if (!inputs.view.pick(event, hit)) return;
          const next = clampMergeAt(mergeAtFromZ(hit.z + dragOffset));
          if (next !== inputs.getParams().mergeAt) inputs.onMergeAt(next);
          return;
        }
        if (pressing && !isClick(pressX, pressY, event.x, event.y)) pressing = false;
        return;
      }
      if (event.type === 'up') {
        if (dragging) {
          dragging = false;
          return;
        }
        if (!pressing) return;
        pressing = false;
        if (!isClick(pressX, pressY, event.x, event.y)) return;
        const index = carAtScreen(event.x, event.y);
        if (index >= 0) inputs.onWave(inputs.state.ids[index]!);
        return;
      }
      pressing = false;
      dragging = false;
    },
  };
}
