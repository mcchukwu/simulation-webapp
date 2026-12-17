import { LANE_WIDTH } from './model';

export const ROAD_HALF_WIDTH = LANE_WIDTH + 0.7;
export const FRAME_HEIGHT = 2.8;
export const OPEN_LANE_X = -LANE_WIDTH / 2;
export const CLOSING_LANE_X = LANE_WIDTH / 2;
export const VISUAL_CAR_LENGTH = 5.6;
export const VISUAL_CAR_WIDTH = 2.15;
export const TAPER_LENGTH = 9.5;
export const TAPER_START = -6.5;
export const TAPER_HANDLE_OFFSET = -2;
export const TAPER_HANDLE_RADIUS = 72;
export const CAR_PICK_RADIUS = 34;

export function carSceneX(lane: number, laneMix: number): number {
  return OPEN_LANE_X + (CLOSING_LANE_X - OPEN_LANE_X) * (lane === 1 ? 1 : laneMix);
}

export function taperPoint(mergePointZ: number, t: number): { x: number; z: number } {
  return {
    x: LANE_WIDTH * t,
    z: mergePointZ + TAPER_START + TAPER_LENGTH * t,
  };
}

export function handleZ(mergePointZ: number): number {
  return mergePointZ + TAPER_HANDLE_OFFSET;
}
