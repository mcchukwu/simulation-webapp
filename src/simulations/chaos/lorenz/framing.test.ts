import { describe, expect, it } from 'vitest';
import { FRAMING_FOV, framingDistance, framingDistanceInArea, framingRadius } from './framing';

const NARROW_RADIUS = 36;
const WIDE_RADIUS = 28;

const TABLET_FACES = [
  ['320x640 phone', 320 / 640],
  ['390x844 phone', 390 / 844],
  ['768x1024 tablet', 768 / 1024],
  ['768x800 tablet', 768 / 800],
  ['768x768 square tablet', 1],
  ['1024x768 landscape tablet', 1024 / 768],
] as const;

describe('Lorenz framing', () => {
  it('keeps the 36-unit framing sphere on narrow and tablet faces', () => {
    for (const [name, aspect] of TABLET_FACES) {
      const radius = framingRadius(aspect);
      expect(radius, name).toBe(NARROW_RADIUS);

      const distance = framingDistance(FRAMING_FOV, aspect, radius);
      const vertical = (FRAMING_FOV * Math.PI) / 360;
      const horizontal = Math.atan(Math.tan(vertical) * aspect);
      const halfWidth = distance * Math.tan(horizontal);
      const halfHeight = distance * Math.tan(vertical);
      expect(halfWidth, name).toBeGreaterThanOrEqual(NARROW_RADIUS);
      expect(halfHeight, name).toBeGreaterThanOrEqual(NARROW_RADIUS);
    }
  });

  it('keeps the tighter desktop and phone-landscape frame', () => {
    expect(framingRadius(1280 / 800)).toBe(WIDE_RADIUS);
    expect(framingRadius(2560 / 1080)).toBe(WIDE_RADIUS);
    expect(framingRadius(844 / 390)).toBe(WIDE_RADIUS);
  });

  it('fits the sphere in the free area left by the HUD', () => {
    const width = 1280;
    const height = 800;
    const insets = { top: 93, right: 344, bottom: 88, left: 272 };
    const radius = 28;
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
        right: 500,
        bottom: 0,
        left: 500,
      },
      radius,
    );
    expect(tight).toBeGreaterThan(distance);
    const bad = framingDistanceInArea(
      FRAMING_FOV,
      width,
      height,
      { top: Number.NaN, right: -10, bottom: Number.POSITIVE_INFINITY, left: 0 },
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
