import { Vector3 } from 'three';
import type { PerspectiveCamera, Scene } from 'three';
import {
  createBubbleNodes,
  type BubbleDraw,
  type BubbleEntry,
  type BubbleTone,
  type RenderedBubble as EngineBubble,
} from '../../../engine/bubbles/nodes';
import type { ViewInsets } from '../../../engine/viewInsets';
import { clamp } from '../../../lib/math';
import { bubbleCapacity, freeStageRect, placeBubble } from './bubbleLayout';
import type { TrafficState } from './model';
import { loopPose } from './path';
import { FORCED_PHRASES, JAM_PHRASES, type ActiveBubble, type ReactionReason } from './reactions';

export interface RenderedBubble {
  id: number;
  car: number;
  text: string;
  reason: ReactionReason;
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
}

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

const entries: BubbleEntry[] = [
  ...FORCED_PHRASES.map((text) => ({ tone: 'warning' as const, text })),
  ...JAM_PHRASES.map((text) => ({ tone: 'accent' as const, text })),
];

function toneFor(reason: ReactionReason): BubbleTone {
  return reason === 'forced-brake' ? 'warning' : 'accent';
}

function emptyDraw(): BubbleDraw {
  return {
    id: 0,
    subject: 0,
    text: '',
    tone: 'accent',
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

function toTrafficBubble(bubble: EngineBubble): RenderedBubble {
  return {
    id: bubble.id,
    car: bubble.subject,
    text: bubble.text,
    reason: bubble.tone === 'warning' ? 'forced-brake' : 'jam',
    x: bubble.x,
    y: bubble.y,
    width: bubble.width,
    height: bubble.height,
    opacity: bubble.opacity,
  };
}

export function createTrafficBubbles(scene: Scene, camera: PerspectiveCamera): TrafficBubbles {
  const nodes = createBubbleNodes(scene, entries);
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
      const tone = toneFor(bubble.reason);
      const size = nodes.size(tone, bubble.text);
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
      draw.subject = bubble.car;
      draw.text = bubble.text;
      draw.tone = tone;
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
      return nodes.snapshot().map(toTrafficBubble);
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
