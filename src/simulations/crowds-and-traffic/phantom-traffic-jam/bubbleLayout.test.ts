import { describe, expect, it } from 'vitest';
import type { ViewInsets } from '../../../engine/viewInsets';
import { bubbleCapacity, freeStageRect, placeBubble, type BubbleRect } from './bubbleLayout';
import { ROAD_RADIUS, ROAD_WIDTH } from './path';

const SIZE = { width: 110, height: 32 };

function inside(box: BubbleRect, rect: BubbleRect): boolean {
  return (
    box.left >= rect.left - 1e-6 &&
    box.right <= rect.right + 1e-6 &&
    box.top >= rect.top - 1e-6 &&
    box.bottom <= rect.bottom + 1e-6
  );
}

function boxAround(center: { x: number; y: number }) {
  return {
    left: center.x - SIZE.width / 2,
    right: center.x + SIZE.width / 2,
    top: center.y - SIZE.height / 2,
    bottom: center.y + SIZE.height / 2,
  };
}

const VIEWPORTS: { name: string; width: number; height: number; insets: ViewInsets }[] = [
  {
    name: 'desktop',
    width: 1280,
    height: 800,
    insets: { top: 93, right: 368, bottom: 96, left: 296 },
  },
  {
    name: 'phone',
    width: 390,
    height: 844,
    insets: { top: 153, right: 0, bottom: 112, left: 0 },
  },
];

describe('bubble placement', () => {
  for (const viewport of VIEWPORTS) {
    it(`keeps bubbles clear of the HUD at ${viewport.name}`, () => {
      const free = freeStageRect(viewport.width, viewport.height, viewport.insets);
      const ringCenter = { x: (free.left + free.right) / 2, y: (free.top + free.bottom) / 2 };
      const radius = Math.min(free.right - free.left, free.bottom - free.top) * 0.47;
      for (let step = 0; step < 16; step += 1) {
        const angle = (step / 16) * Math.PI * 2;
        const anchor = {
          x: ringCenter.x + Math.cos(angle) * radius,
          y: ringCenter.y + Math.sin(angle) * radius,
        };
        const center = placeBubble(anchor, ringCenter, SIZE, free);
        expect(inside(boxAround(center), free)).toBe(true);
      }
    });
  }

  it('pulls the bubble inward so the road ring stays clear', () => {
    const radius = 300;
    const ringCenter = { x: 400, y: 300 };
    const free = { left: 0, top: 0, right: 800, bottom: 600 };
    const innerRoad = radius * (1 - ROAD_WIDTH / (2 * ROAD_RADIUS));
    for (let step = 0; step < 24; step += 1) {
      const angle = (step / 24) * Math.PI * 2;
      const anchor = {
        x: ringCenter.x + Math.cos(angle) * radius,
        y: ringCenter.y + Math.sin(angle) * radius,
      };
      const center = placeBubble(anchor, ringCenter, SIZE, free);
      const inward = { x: ringCenter.x - anchor.x, y: ringCenter.y - anchor.y };
      expect((center.x - anchor.x) * inward.x + (center.y - anchor.y) * inward.y).toBeGreaterThan(
        0,
      );
      const box = boxAround(center);
      for (const [x, y] of [
        [box.left, box.top],
        [box.right, box.top],
        [box.left, box.bottom],
        [box.right, box.bottom],
      ]) {
        expect(Math.hypot(x! - ringCenter.x, y! - ringCenter.y)).toBeLessThan(innerRoad);
      }
    }
  });

  it('handles an empty or inverted inset area without producing NaN', () => {
    const free = freeStageRect(200, 120, { top: 150, right: 150, bottom: 150, left: 150 });
    const center = placeBubble({ x: 100, y: 60 }, { x: 100, y: 60 }, SIZE, free);
    expect(Number.isFinite(center.x)).toBe(true);
    expect(Number.isFinite(center.y)).toBe(true);
  });

  it('clamps invalid insets back to the stage', () => {
    const free = freeStageRect(400, 300, {
      top: Number.NaN,
      right: -20,
      bottom: 1000,
      left: 40,
    });
    expect(free.left).toBe(40);
    expect(free.top).toBe(0);
    expect(free.right).toBe(400);
    expect(free.bottom).toBe(0);
  });

  it('allows two bubbles on desktop, one on phones and one under reduced motion', () => {
    expect(bubbleCapacity(1280, false)).toBe(2);
    expect(bubbleCapacity(1100, false)).toBe(2);
    expect(bubbleCapacity(844, false)).toBe(1);
    expect(bubbleCapacity(390, false)).toBe(1);
    expect(bubbleCapacity(1280, true)).toBe(1);
  });
});
