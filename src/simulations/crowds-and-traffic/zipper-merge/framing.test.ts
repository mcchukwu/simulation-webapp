import { PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import type { ViewInsets } from '../../../engine/viewInsets';
import { FRAMING_FOV, frameRoad, projectedRoadBox } from './framing';

const CASES: { name: string; width: number; height: number; insets: ViewInsets }[] = [
  {
    name: 'desktop',
    width: 1280,
    height: 800,
    insets: { top: 156, right: 0, bottom: 132, left: 0 },
  },
  {
    name: 'tablet',
    width: 768,
    height: 1024,
    insets: { top: 148, right: 0, bottom: 176, left: 0 },
  },
  {
    name: 'phone portrait',
    width: 390,
    height: 844,
    insets: { top: 148, right: 0, bottom: 204, left: 0 },
  },
  {
    name: 'phone landscape',
    width: 844,
    height: 390,
    insets: { top: 148, right: 0, bottom: 148, left: 0 },
  },
];

function placeCamera(width: number, height: number, insets: ViewInsets): PerspectiveCamera {
  const framing = frameRoad(width, height, insets);
  const camera = new PerspectiveCamera(FRAMING_FOV, width / height, 0.1, 2000);
  camera.position.copy(framing.target).addScaledVector(framing.direction, framing.distance);
  camera.lookAt(framing.target);
  camera.updateMatrixWorld();
  return camera;
}

describe('road framing', () => {
  for (const item of CASES) {
    it(`fits the road inside the free area at ${item.name}`, () => {
      const camera = placeCamera(item.width, item.height, item.insets);
      const box = projectedRoadBox(camera, item.width, item.height);
      const free = {
        left: item.insets.left,
        top: item.insets.top,
        right: item.width - item.insets.right,
        bottom: item.height - item.insets.bottom,
      };
      expect(box.left).toBeGreaterThanOrEqual(free.left - 1);
      expect(box.right).toBeLessThanOrEqual(free.right + 1);
      expect(box.top).toBeGreaterThanOrEqual(free.top - 1);
      expect(box.bottom).toBeLessThanOrEqual(free.bottom + 1);
    });
  }

  it('uses the free area and stays finite at tiny sizes', () => {
    const framing = frameRoad(1, 1, { top: 10, right: 10, bottom: 10, left: 10 });
    expect(Number.isFinite(framing.distance)).toBe(true);
    expect(Number.isFinite(framing.target.x)).toBe(true);
    expect(framing.distance).toBeGreaterThan(0);
  });

  it('frames the merge stretch larger than the full road', () => {
    const camera = placeCamera(1280, 800, CASES[0]!.insets);
    const box = projectedRoadBox(camera, 1280, 800);
    expect(box.bottom - box.top).toBeGreaterThan(300);
    expect(box.right - box.left).toBeGreaterThan(300);
  });
});
