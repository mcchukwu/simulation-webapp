import { describe, expect, it } from 'vitest';
import { PerspectiveCamera } from 'three';
import {
  FRAMING_FOV,
  VIEW_RADIUS,
  frameDistance,
  initialDirection,
  projectedOrbitBox,
} from './framing';

describe('orbit sandbox framing', () => {
  it('starts above the orbital plane looking down at Earth', () => {
    const direction = initialDirection();
    expect(direction.length()).toBeCloseTo(1, 12);
    expect(direction.y).toBeGreaterThan(0);
    expect(direction.z).toBeGreaterThan(0);
  });

  it('fits the orbit view radius inside the free area', () => {
    const width = 1280;
    const height = 800;
    const insets = { top: 92, right: 344, bottom: 132, left: 296 };
    const freeW = width - insets.left - insets.right;
    const freeH = height - insets.top - insets.bottom;
    const distance = frameDistance(VIEW_RADIUS, width, height, insets);
    const tanV = Math.tan((FRAMING_FOV * Math.PI) / 360);
    const pixelRadius =
      (VIEW_RADIUS * height) /
      (2 * tanV * Math.sqrt(distance * distance - VIEW_RADIUS * VIEW_RADIUS));
    expect(pixelRadius).toBeCloseTo(0.92 * Math.min(freeW, freeH) * 0.5, 6);
  });

  it('pulls back when the free area gets tighter and ignores bad insets', () => {
    const open = frameDistance(VIEW_RADIUS, 844, 390, { top: 0, right: 0, bottom: 0, left: 0 });
    const tight = frameDistance(VIEW_RADIUS, 844, 390, {
      top: 0,
      right: 300,
      bottom: 0,
      left: 300,
    });
    expect(tight).toBeGreaterThan(open);
    const bad = frameDistance(VIEW_RADIUS, 844, 390, {
      top: Number.NaN,
      right: -50,
      bottom: Number.POSITIVE_INFINITY,
      left: 0,
    });
    expect(bad).toBeCloseTo(open, 12);
  });

  it('projects the view circle inside the viewport', () => {
    const width = 1280;
    const height = 800;
    const insets = { top: 0, right: 0, bottom: 0, left: 0 };
    const direction = initialDirection();
    const distance = frameDistance(VIEW_RADIUS, width, height, insets);
    const camera = new PerspectiveCamera(FRAMING_FOV, width / height, 0.1, 100);
    camera.position.copy(direction).multiplyScalar(distance);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const box = projectedOrbitBox(camera, width, height);
    const tanV = Math.tan((FRAMING_FOV * Math.PI) / 360);
    const pixelRadius =
      (VIEW_RADIUS * height) /
      (2 * tanV * Math.sqrt(distance * distance - VIEW_RADIUS * VIEW_RADIUS));
    expect(box.left).toBeGreaterThanOrEqual(width / 2 - pixelRadius - 0.5);
    expect(box.right).toBeLessThanOrEqual(width / 2 + pixelRadius + 0.5);
    expect(box.top).toBeGreaterThanOrEqual(height / 2 - pixelRadius - 0.5);
    expect(box.bottom).toBeLessThanOrEqual(height / 2 + pixelRadius + 0.5);
    expect(box.right - box.left).toBeGreaterThan(200);
    expect(box.bottom - box.top).toBeGreaterThan(100);
  });
});
