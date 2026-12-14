import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { viewOffsetFor, type ViewInsets } from '../../../engine/viewInsets';
import { FRAMING_FOV, frameTank, initialDirection, projectedTankBox } from './framing';
import { CLICK_SLOP, isClick } from './view';

const SIZE = 12;

interface ViewportCase {
  name: string;
  width: number;
  height: number;
  insets: ViewInsets;
}

const DESKTOP_INSETS = { top: 93, right: 344, bottom: 80, left: 0 };
const PHONE_INSETS = { top: 85, right: 0, bottom: 94, left: 0 };

const VIEWPORTS: ViewportCase[] = [
  { name: 'desktop', width: 1280, height: 800, insets: DESKTOP_INSETS },
  { name: 'phone portrait', width: 390, height: 844, insets: PHONE_INSETS },
  { name: 'phone landscape', width: 844, height: 390, insets: PHONE_INSETS },
];

const DIRECTIONS: Record<string, Vector3> = {
  initial: initialDirection(),
  dragged: new Vector3(0.3, 0.7, 0.5).normalize(),
};

function placeCamera(width: number, height: number, insets: ViewInsets, direction: Vector3) {
  const framing = frameTank(SIZE, width, height, insets, direction);
  const camera = new PerspectiveCamera(FRAMING_FOV, width / height, 0.1, 1000);
  camera.position
    .copy(framing.target)
    .addScaledVector(direction.clone().normalize(), framing.distance);
  camera.lookAt(framing.target);
  const offset = viewOffsetFor(width, height, insets);
  camera.setViewOffset(width, height, offset.x, offset.y, width, height);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return { box: projectedTankBox(camera, width, height, SIZE), camera, framing };
}

describe('projected framing', () => {
  for (const viewport of VIEWPORTS) {
    for (const [name, direction] of Object.entries(DIRECTIONS)) {
      it(`fits the ${name} view inside the free area at ${viewport.name}`, () => {
        const { box } = placeCamera(viewport.width, viewport.height, viewport.insets, direction);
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
        expect(Math.max(fillX, fillY)).toBeGreaterThan(0.9);
      });
    }
  }

  it('keeps the tank clear of the tray on the 844x390 stage', () => {
    const { box } = placeCamera(844, 390, PHONE_INSETS, initialDirection());
    expect(box.bottom).toBeLessThanOrEqual(316);
  });

  it('keeps the user direction and refits when the aspect changes', () => {
    const direction = new Vector3(0.25, 0.72, 0.5).normalize();
    const before = placeCamera(1280, 800, DESKTOP_INSETS, direction);
    const after = placeCamera(390, 844, PHONE_INSETS, direction);
    const beforeDirection = before.camera.position.clone().sub(before.framing.target).normalize();
    const afterDirection = after.camera.position.clone().sub(after.framing.target).normalize();

    expect(afterDirection.dot(beforeDirection)).toBeCloseTo(1, 6);
    expect(Math.abs(after.framing.distance - before.framing.distance)).toBeGreaterThan(1);
    expect(after.box.left).toBeGreaterThanOrEqual(0);
    expect(after.box.right).toBeLessThanOrEqual(390);
    expect(after.box.top).toBeGreaterThanOrEqual(PHONE_INSETS.top);
    expect(after.box.bottom).toBeLessThanOrEqual(844 - PHONE_INSETS.bottom);
  });
});

describe('click slop', () => {
  it('treats a press under the slop as a click and a larger move as a drag', () => {
    expect(CLICK_SLOP).toBe(4);
    expect(isClick(10, 10, 10, 14)).toBe(true);
    expect(isClick(10, 10, 12, 13)).toBe(true);
    expect(isClick(10, 10, 13, 14)).toBe(false);
    expect(isClick(10, 10, 10, 0)).toBe(false);
  });
});
