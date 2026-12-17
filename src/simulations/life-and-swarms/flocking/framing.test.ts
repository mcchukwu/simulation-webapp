import { describe, expect, it } from 'vitest';
import { FRAMING_FOV, framingDistance, framingDistanceInArea, framingRadius } from './framing';
import { START_RADIUS } from './tuning';

const FACES = [
  ['320x640 phone', 320 / 640],
  ['390x844 phone', 390 / 844],
  ['768x1024 tablet', 768 / 1024],
  ['1280x800 desktop', 1280 / 800],
] as const;

describe('framing', () => {
  it('keeps the starting flock inside a phone frame', () => {
    for (const [name, aspect] of FACES) {
      const radius = framingRadius(aspect);
      expect(radius, name).toBeGreaterThanOrEqual(START_RADIUS + 2);

      const distance = framingDistance(FRAMING_FOV, aspect, radius);
      const vertical = (FRAMING_FOV * Math.PI) / 360;
      const horizontal = Math.atan(Math.tan(vertical) * aspect);
      const halfWidth = distance * Math.tan(horizontal);
      const halfHeight = distance * Math.tan(vertical);
      expect(halfWidth, name).toBeGreaterThanOrEqual(START_RADIUS + 1);
      expect(halfHeight, name).toBeGreaterThanOrEqual(START_RADIUS + 1);
    }
  });

  it('fits the flock sphere in the free area left by the HUD', () => {
    const width = 1280;
    const height = 800;
    const insets = { top: 93, right: 344, bottom: 88, left: 272 };
    const radius = framingRadius(width / height);
    const distance = framingDistanceInArea(FRAMING_FOV, width, height, insets, radius);
    const tanV = Math.tan((FRAMING_FOV * Math.PI) / 360);
    const freeW = width - insets.left - insets.right;
    const freeH = height - insets.top - insets.bottom;
    const pixelRadius =
      (radius * height) / (2 * tanV * Math.sqrt(distance * distance - radius * radius));
    expect(pixelRadius).toBeCloseTo(0.92 * Math.min(freeW, freeH) * 0.5, 6);

    const tight = framingDistanceInArea(
      FRAMING_FOV,
      width,
      height,
      {
        top: 0,
        right: 450,
        bottom: 0,
        left: 450,
      },
      radius,
    );
    expect(tight).toBeGreaterThan(distance);
    const bad = framingDistanceInArea(
      FRAMING_FOV,
      width,
      height,
      { top: Number.NaN, right: -5, bottom: Number.POSITIVE_INFINITY, left: 0 },
      radius,
    );
    expect(bad).toBeCloseTo(
      framingDistanceInArea(
        FRAMING_FOV,
        width,
        height,
        { top: 0, right: 0, bottom: 0, left: 0 },
        radius,
      ),
      12,
    );
  });
});
