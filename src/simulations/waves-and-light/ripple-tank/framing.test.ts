import { describe, expect, it } from 'vitest';
import { FRAMING_FOV, fitDistance } from './view';

const halfAngle = (FRAMING_FOV * Math.PI) / 360;
const tanHalf = Math.tan(halfAngle);

describe('framing', () => {
  it('puts the whole square inside both field-of-view axes', () => {
    for (const aspect of [0.46, 0.75, 1, 1.6, 2.4]) {
      const distance = fitDistance(12, aspect);
      const verticalReach = distance * tanHalf;
      const horizontalReach = verticalReach * aspect;
      expect(verticalReach).toBeGreaterThanOrEqual(6);
      expect(horizontalReach).toBeGreaterThanOrEqual(6);
    }
  });

  it('backs away further on a portrait screen than a landscape one', () => {
    expect(fitDistance(12, 0.46)).toBeGreaterThan(fitDistance(12, 1.6));
  });
});
