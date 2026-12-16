import { CAR_LENGTH, LOOP_LENGTH } from './model';

export const ROAD_RADIUS = 10;
export const ROAD_WIDTH = 2.8;
export const LOOP_SCALE = (Math.PI * 2 * ROAD_RADIUS) / LOOP_LENGTH;
export const CAR_LENGTH_SCENE = CAR_LENGTH * LOOP_SCALE;
export const CAR_WIDTH_SCENE = 0.36;
export const POINTER_RADIUS = 1.6;

export interface LoopPose {
  x: number;
  z: number;
  yaw: number;
}

export function loopPose(position: number, out: LoopPose): void {
  const wrapped = ((position % LOOP_LENGTH) + LOOP_LENGTH) % LOOP_LENGTH;
  const angle = (wrapped / LOOP_LENGTH) * Math.PI * 2;
  out.x = Math.cos(angle) * ROAD_RADIUS;
  out.z = Math.sin(angle) * ROAD_RADIUS;
  out.yaw = -angle - Math.PI / 2;
}

export function nearestCar(
  state: { count: number; positions: Float64Array },
  x: number,
  z: number,
  maxDistance: number = POINTER_RADIUS,
): number {
  let closest = -1;
  let best = maxDistance;
  const pose: LoopPose = { x: 0, z: 0, yaw: 0 };
  for (let index = 0; index < state.count; index += 1) {
    loopPose(state.positions[index]!, pose);
    const distance = Math.hypot(pose.x - x, pose.z - z);
    if (distance <= best) {
      best = distance;
      closest = index;
    }
  }
  return closest;
}
