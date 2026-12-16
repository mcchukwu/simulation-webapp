import { Vector3 } from 'three';
import type { PerspectiveCamera, Scene } from 'three';
import type { ViewInsets } from '../../../engine/viewInsets';
import { clamp } from '../../../lib/math';
import { bubbleCapacity, freeStageRect, placeBubble } from './bubbleLayout';
import { createBubbleNodes, type BubbleDraw, type RenderedBubble } from './bubbleNodes';
import type { TrafficState } from './model';
import { loopPose } from './path';
import type { ActiveBubble } from './reactions';

export type { RenderedBubble } from './bubbleNodes';

export interface TrafficBubbles {
  capacity(width: number): number;
  update(
    bubbles: readonly ActiveBubble[],
    state: TrafficState,
    width: number,
    height: number,
    insets: ViewInsets,
  ): void;
  snapshot(): RenderedBubble[];
  setTheme(): void;
  dispose(): void;
}

function emptyDraw(): BubbleDraw {
  return {
    id: 0,
    car: 0,
    text: '',
    reason: 'jam',
    centerX: 0,
    centerY: 0,
    anchorX: 0,
    anchorY: 0,
    width: 0,
    height: 0,
    opacity: 0,
    scale: 1,
  };
}

export function createTrafficBubbles(scene: Scene, camera: PerspectiveCamera): TrafficBubbles {
  const nodes = createBubbleNodes(scene);
  const draws: BubbleDraw[] = [emptyDraw(), emptyDraw()];
  const usedDraws: BubbleDraw[] = [];
  const pose = { x: 0, z: 0, yaw: 0 };
  const projected = new Vector3();
  const anchor = { x: 0, y: 0 };
  const ringCenter = { x: 0, y: 0 };
  const motionQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let reducedMotion = motionQuery?.matches ?? false;
  const onMotionChange = () => {
    reducedMotion = motionQuery?.matches ?? false;
  };
  motionQuery?.addEventListener('change', onMotionChange);

  function update(
    bubbles: readonly ActiveBubble[],
    state: TrafficState,
    width: number,
    height: number,
    insets: ViewInsets,
  ): void {
    const safeWidth = Math.max(1, Number.isFinite(width) ? width : 1);
    const safeHeight = Math.max(1, Number.isFinite(height) ? height : 1);
    const free = freeStageRect(safeWidth, safeHeight, insets);
    ringCenter.x = (free.left + free.right) / 2;
    ringCenter.y = (free.top + free.bottom) / 2;
    const bounds = freeStageRect(safeWidth, safeHeight, insets, 6);
    camera.updateMatrixWorld();

    usedDraws.length = 0;
    for (let index = 0; index < draws.length; index += 1) {
      const bubble = bubbles[index];
      if (!bubble || bubble.car < 0 || bubble.car >= state.count) continue;
      const size = nodes.size(bubble.reason, bubble.text);
      if (!size) continue;
      loopPose(state.positions[bubble.car]!, pose);
      projected.set(pose.x, 0.1, pose.z).project(camera);
      anchor.x = ((projected.x + 1) / 2) * safeWidth;
      anchor.y = ((1 - projected.y) / 2) * safeHeight;
      const center = placeBubble(anchor, ringCenter, size, bounds);
      const fadeIn = Math.min(1, bubble.age / 0.12);
      const fadeOut = clamp((bubble.life - bubble.age) / 0.35, 0, 1);
      const popProgress = clamp(bubble.age / 0.16, 0, 1);
      const draw = draws[usedDraws.length]!;
      draw.id = bubble.id;
      draw.car = bubble.car;
      draw.text = bubble.text;
      draw.reason = bubble.reason;
      draw.centerX = center.x;
      draw.centerY = center.y;
      draw.anchorX = anchor.x;
      draw.anchorY = anchor.y;
      draw.width = size.width;
      draw.height = size.height;
      draw.opacity = Math.min(fadeIn, fadeOut);
      draw.scale = reducedMotion ? 1 : 0.86 + 0.14 * (1 - (1 - popProgress) ** 2);
      usedDraws.push(draw);
    }
    nodes.draw(usedDraws, camera, safeWidth, safeHeight);
  }

  return {
    capacity(width) {
      return bubbleCapacity(width, reducedMotion);
    },
    update,
    snapshot() {
      return nodes.snapshot();
    },
    setTheme() {
      nodes.setTheme();
    },
    dispose() {
      motionQuery?.removeEventListener('change', onMotionChange);
      nodes.dispose();
    },
  };
}
