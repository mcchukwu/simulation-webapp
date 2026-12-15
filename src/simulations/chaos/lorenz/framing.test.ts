import { describe, expect, it } from 'vitest';
import { FRAMING_FOV, framingDistance, framingRadius } from './framing';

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
});
