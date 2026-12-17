import {
  fitCenter,
  type BubblePoint,
  type BubbleRect,
  type BubbleSize,
} from '../../../engine/bubbles/stageRect';
import { ROAD_RADIUS, ROAD_WIDTH } from './path';

export {
  bubbleCapacity,
  freeStageRect,
  type BubblePoint,
  type BubbleRect,
  type BubbleSize,
} from '../../../engine/bubbles/stageRect';

const ROAD_GAP = 18;

/**
 * Places a speech bubble just inside the road ring, on the inward side of its
 * car, then clamps its body inside the HUD-free area. Keeping it pulled inward
 * leaves the road and cars visible and keeps it clear of every HUD panel.
 */
export function placeBubble(
  anchor: BubblePoint,
  ringCenter: BubblePoint,
  size: BubbleSize,
  bounds: BubbleRect,
): BubblePoint {
  let dx = ringCenter.x - anchor.x;
  let dy = ringCenter.y - anchor.y;
  let distance = Math.hypot(dx, dy);
  if (distance < 1e-6) {
    dx = (bounds.left + bounds.right) / 2 - anchor.x;
    dy = (bounds.top + bounds.bottom) / 2 - anchor.y;
    distance = Math.hypot(dx, dy);
  }
  const ux = distance > 1e-6 ? dx / distance : 0;
  const uy = distance > 1e-6 ? dy / distance : -1;

  const halfAlong = (Math.abs(ux) * size.width + Math.abs(uy) * size.height) / 2;
  const anchorRadius = Math.hypot(anchor.x - ringCenter.x, anchor.y - ringCenter.y);
  const roadHalf = anchorRadius * (ROAD_WIDTH / (2 * ROAD_RADIUS));
  const offset = halfAlong + roadHalf + ROAD_GAP;
  const desiredX = anchor.x + ux * offset;
  const desiredY = anchor.y + uy * offset;

  return {
    x: fitCenter(desiredX, bounds.left + size.width / 2, bounds.right - size.width / 2),
    y: fitCenter(desiredY, bounds.top + size.height / 2, bounds.bottom - size.height / 2),
  };
}
