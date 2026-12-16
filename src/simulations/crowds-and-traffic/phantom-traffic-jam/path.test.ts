import { describe, expect, it } from 'vitest';
import { makeRng } from '../../../engine/rng';
import { createTraffic } from './model';
import { ROAD_RADIUS, loopPose, nearestCar } from './path';

describe('ring path', () => {
  it('maps the loop onto a circle and turns with the traffic', () => {
    const pose = { x: 0, z: 0, yaw: 0 };
    loopPose(0, pose);
    expect(pose.x).toBeCloseTo(ROAD_RADIUS, 6);
    expect(pose.z).toBeCloseTo(0, 6);
    expect(pose.yaw).toBeCloseTo(-Math.PI / 2, 6);

    loopPose(100, pose);
    expect(Math.hypot(pose.x, pose.z)).toBeCloseTo(ROAD_RADIUS, 6);
    expect(pose.x).toBeCloseTo(0, 6);
    expect(pose.z).toBeCloseTo(ROAD_RADIUS, 6);
    expect(Math.cos(pose.yaw)).toBeCloseTo(-1, 6);
    expect(Math.sin(pose.yaw)).toBeCloseTo(0, 6);
  });

  it('picks the nearest car and ignores empty road', () => {
    const state = createTraffic({ density: 20, followingGap: 10, reactionTime: 0.8 }, makeRng(4));
    const pose = { x: 0, z: 0, yaw: 0 };
    for (let index = 0; index < state.count; index += 1) {
      loopPose(state.positions[index]!, pose);
      expect(nearestCar(state, pose.x, pose.z)).toBe(index);
    }
    expect(nearestCar(state, 0, 0)).toBe(-1);
  });
});
