import { describe, expect, it } from 'vitest';
import { PerspectiveCamera } from 'three';
import { viewOffsetFor, type ViewInsets } from '../../../engine/viewInsets';
import { FRAMING_FOV, frameLoop, projectedLoopBox } from './framing';

const VIEWPORTS: { name: string; width: number; height: number; insets: ViewInsets }[] = [
  {
    name: 'desktop',
    width: 1280,
    height: 800,
    insets: { top: 93, right: 344, bottom: 96, left: 0 },
  },
  {
    name: 'phone portrait',
    width: 390,
    height: 844,
    insets: { top: 85, right: 0, bottom: 112, left: 0 },
  },
  {
    name: 'phone landscape',
    width: 844,
    height: 390,
    insets: { top: 85, right: 0, bottom: 112, left: 0 },
  },
];

function placeCamera(width: number, height: number, insets: ViewInsets) {
  const framing = frameLoop(width, height, insets);
  const camera = new PerspectiveCamera(FRAMING_FOV, width / height, 0.1, 1000);
  camera.position.copy(framing.target).addScaledVector(framing.direction, framing.distance);
  camera.lookAt(framing.target);
  const offset = viewOffsetFor(width, height, insets);
  camera.setViewOffset(width, height, offset.x, offset.y, width, height);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return { box: projectedLoopBox(camera, width, height), framing };
}

describe('loop framing', () => {
  for (const viewport of VIEWPORTS) {
    it(`fits the whole ring inside the free area at ${viewport.name}`, () => {
      const { box } = placeCamera(viewport.width, viewport.height, viewport.insets);
      const freeLeft = viewport.insets.left;
      const freeRight = viewport.width - viewport.insets.right;
      const freeTop = viewport.insets.top;
      const freeBottom = viewport.height - viewport.insets.bottom;

      expect(box.left).toBeGreaterThanOrEqual(freeLeft - 0.5);
      expect(box.right).toBeLessThanOrEqual(freeRight + 0.5);
      expect(box.top).toBeGreaterThanOrEqual(freeTop - 0.5);
      expect(box.bottom).toBeLessThanOrEqual(freeBottom + 0.5);
      expect(Math.abs((box.left + box.right) / 2 - (freeLeft + freeRight) / 2)).toBeLessThan(1.5);
      expect(Math.abs((box.top + box.bottom) / 2 - (freeTop + freeBottom) / 2)).toBeLessThan(1.5);

      const fillX = (box.right - box.left) / (freeRight - freeLeft);
      const fillY = (box.bottom - box.top) / (freeBottom - freeTop);
      expect(Math.max(fillX, fillY)).toBeGreaterThan(0.85);
    });
  }

  it('looks down from above with a fixed direction', () => {
    const first = frameLoop(1280, 800, VIEWPORTS[0]!.insets);
    const second = frameLoop(390, 844, VIEWPORTS[1]!.insets);
    expect(first.direction.y).toBeGreaterThan(0.8);
    expect(second.direction.distanceTo(first.direction)).toBeLessThan(1e-9);
  });
});
