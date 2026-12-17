import { describe, expect, it } from 'vitest';
import type { BubbleRect } from './bubbleLayout';
import { placeCarBubble } from './bubbleLayout';

const SIZE = { width: 110, height: 32 };
const BOUNDS: BubbleRect = { left: 10, top: 10, right: 1270, bottom: 680 };

function inside(center: { x: number; y: number }, bounds: BubbleRect): boolean {
  return (
    center.x - SIZE.width / 2 >= bounds.left - 1e-6 &&
    center.x + SIZE.width / 2 <= bounds.right + 1e-6 &&
    center.y - SIZE.height / 2 >= bounds.top - 1e-6 &&
    center.y + SIZE.height / 2 <= bounds.bottom + 1e-6
  );
}

describe('car bubble placement', () => {
  it('sits above its car and keeps the anchor uncovered', () => {
    const anchor = { x: 640, y: 400 };
    const center = placeCarBubble(anchor, SIZE, BOUNDS);
    expect(inside(center, BOUNDS)).toBe(true);
    expect(center.x).toBeCloseTo(anchor.x, 6);
    expect(center.y + SIZE.height / 2).toBeLessThan(anchor.y);
  });

  it('flips below when the car is near the top edge', () => {
    const anchor = { x: 640, y: 31 };
    const center = placeCarBubble(anchor, SIZE, BOUNDS);
    expect(inside(center, BOUNDS)).toBe(true);
    expect(center.y - SIZE.height / 2).toBeGreaterThan(anchor.y);
  });

  it('clamps near side edges without moving the car anchor inside the bubble', () => {
    const anchor = { x: 14, y: 300 };
    const center = placeCarBubble(anchor, SIZE, BOUNDS);
    expect(inside(center, BOUNDS)).toBe(true);
    expect(center.x - SIZE.width / 2).toBeCloseTo(BOUNDS.left, 6);
  });

  it('handles an inverted inset area without producing NaN', () => {
    const bounds = { left: 100, top: 100, right: 50, bottom: 40 };
    const center = placeCarBubble({ x: 70, y: 70 }, SIZE, bounds);
    expect(Number.isFinite(center.x)).toBe(true);
    expect(Number.isFinite(center.y)).toBe(true);
  });
});
