import { describe, expect, it } from 'vitest';
import { FRAMING_FOV, framingDistance, framingRadius } from './framing';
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
});
