import { describe, expect, it } from 'vitest';
import { applyDrag, normalisedPoint } from './heroPointer';

describe('normalisedPoint', () => {
  it('maps the centre to zero and the corners to the unit square', () => {
    const centre = normalisedPoint({ width: 100, height: 50 }, 50, 25);
    expect(centre[0]).toBeCloseTo(0);
    expect(centre[1]).toBeCloseTo(0);
    expect(normalisedPoint({ width: 100, height: 50 }, 0, 0)).toEqual([-1, 1]);
    expect(normalisedPoint({ width: 100, height: 50 }, 100, 50)).toEqual([1, -1]);
  });

  it('never divides by a zero-sized box', () => {
    expect(normalisedPoint({ width: 0, height: 0 }, 0, 0)).toEqual([-1, 1]);
  });
});

describe('applyDrag', () => {
  it('turns right with a positive horizontal drag and leaves the tilt alone', () => {
    const rotation = { x: 0.86, z: 0 };
    applyDrag(rotation, 100, 0);
    expect(rotation.z).toBeCloseTo(0.4);
    expect(rotation.x).toBeCloseTo(0.86);
  });

  it('clamps the tilt between 0.35 and 1.3 radians', () => {
    const up = { x: 0.86, z: 0 };
    applyDrag(up, 0, 1000);
    expect(up.x).toBe(1.3);

    const down = { x: 0.86, z: 0 };
    applyDrag(down, 0, -1000);
    expect(down.x).toBe(0.35);
  });
});
