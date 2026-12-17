import { Vector3 } from 'three';
import type { PerspectiveCamera, Scene } from 'three';
import {
  createBubbleNodes,
  type BubbleDraw,
  type BubbleEntry,
  type BubbleTone,
  type RenderedBubble,
} from '../../../engine/bubbles/nodes';
import type { ViewInsets } from '../../../engine/viewInsets';
import { clamp } from '../../../lib/math';
import { bubbleCapacity, freeStageRect, placeCarBubble } from './bubbleLayout';
import { findCar, type MergeState } from './model';
import { carSceneX } from './path';
import {
  CUTOFF_PHRASES,
  THANKS_PHRASES,
  WAITING_PHRASES,
  type ActiveBubble,
  type ReactionKind,
} from './reactions';

export interface MergeBubbles {
  capacity(width: number): number;
  update(
    bubbles: readonly ActiveBubble[],
    state: MergeState,
    width: number,
    height: number,
    insets: ViewInsets,
  ): void;
  snapshot(): RenderedBubble[];
  setTheme(): void;
  dispose(): void;
}

const entries: BubbleEntry[] = [
  ...THANKS_PHRASES.map((text) => ({ tone: 'accent' as const, text })),
  ...CUTOFF_PHRASES.map((text) => ({ tone: 'warning' as const, text })),
  ...WAITING_PHRASES.map((text) => ({ tone: 'warning' as const, text })),
];

function toneFor(kind: ReactionKind): BubbleTone {
  return kind === 'thanks' ? 'accent' : 'warning';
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

export function createMergeBubbles(scene: Scene, camera: PerspectiveCamera): MergeBubbles {
  const nodes = createBubbleNodes(scene, entries);
  const draws: BubbleDraw[] = [emptyDraw(), emptyDraw()];
  const usedDraws: BubbleDraw[] = [];
  const projected = new Vector3();
  const anchor = { x: 0, y: 0 };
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
    state: MergeState,
    width: number,
    height: number,
    insets: ViewInsets,
  ): void {
    const safeWidth = Math.max(1, Number.isFinite(width) ? width : 1);
    const safeHeight = Math.max(1, Number.isFinite(height) ? height : 1);
    const bounds = freeStageRect(safeWidth, safeHeight, insets, 6);
    camera.updateMatrixWorld();

    usedDraws.length = 0;
    for (let slot = 0; slot < draws.length; slot += 1) {
      const bubble = bubbles[slot];
      if (!bubble) continue;
      const index = findCar(state, bubble.carId);
      if (index < 0) continue;
      const tone = toneFor(bubble.kind);
      const size = nodes.size(tone, bubble.text);
      if (!size) continue;
      const x = carSceneX(state.lanes[index]!, state.laneMix[index]!);
      projected.set(x, 0.6, state.z[index]!).project(camera);
      anchor.x = ((projected.x + 1) / 2) * safeWidth;
      anchor.y = ((1 - projected.y) / 2) * safeHeight;
      const center = placeCarBubble(anchor, size, bounds);
      const fadeIn = Math.min(1, bubble.age / 0.12);
      const fadeOut = clamp((bubble.life - bubble.age) / 0.35, 0, 1);
      const popProgress = clamp(bubble.age / 0.16, 0, 1);
      const draw = draws[usedDraws.length]!;
      draw.id = bubble.id;
      draw.subject = bubble.carId;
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
