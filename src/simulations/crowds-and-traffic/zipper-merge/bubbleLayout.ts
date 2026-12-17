import {
  fitCenter,
  type BubblePoint,
  type BubbleRect,
  type BubbleSize,
} from '../../../engine/bubbles/stageRect';

export {
  bubbleCapacity,
  freeStageRect,
  type BubblePoint,
  type BubbleRect,
  type BubbleSize,
} from '../../../engine/bubbles/stageRect';

const GAP = 24;

/** Places a bubble above its car, flipping below when the top edge is tight. */
export function placeCarBubble(
  anchor: BubblePoint,
  size: BubbleSize,
  bounds: BubbleRect,
): BubblePoint {
  const halfW = size.width / 2;
  const halfH = size.height / 2;
  const minY = bounds.top + halfH;
  const maxY = bounds.bottom - halfH;
  const above = anchor.y - GAP - size.height + halfH;
  const below = anchor.y + GAP + size.height - halfH;
  let y = above;
  if (above < minY) {
    y = below <= maxY ? below : fitCenter(above, minY, maxY);
  }
  return {
    x: fitCenter(anchor.x, bounds.left + halfW, bounds.right - halfW),
    y: fitCenter(y, minY, maxY),
  };
}
