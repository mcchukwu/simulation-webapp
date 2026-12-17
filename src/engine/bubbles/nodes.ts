import { Color, Group, Vector3 } from 'three';
import type { PerspectiveCamera, Scene } from 'three';
import { createBubbleSlot, type BubbleDraw, type RenderedBubble } from './slot';
import {
  createBubbleAtlas,
  readBubblePalette,
  type BubbleAtlas,
  type BubbleEntry,
  type BubblePalette,
  type BubbleTone,
} from './texture';

const SLOT_COUNT = 2;

export type { BubbleDraw, RenderedBubble } from './slot';
export type { BubbleEntry, BubbleTone } from './texture';

export interface BubbleNodes {
  draw(
    draws: readonly BubbleDraw[],
    camera: PerspectiveCamera,
    width: number,
    height: number,
  ): void;
  size(tone: BubbleTone, text: string): { width: number; height: number } | undefined;
  snapshot(): RenderedBubble[];
  setTheme(): void;
  dispose(): void;
}

export function createBubbleNodes(scene: Scene, entries: readonly BubbleEntry[]): BubbleNodes {
  const group = new Group();
  scene.add(group);

  let palette: BubblePalette = readBubblePalette();
  let atlas: BubbleAtlas = createBubbleAtlas(entries, palette);
  const toneColors = {
    warning: new Color(palette.warning),
    accent: new Color(palette.accent),
  };
  const slots = Array.from({ length: SLOT_COUNT }, () => createBubbleSlot(group));
  const p0 = new Vector3();
  const p1 = new Vector3();

  function draw(
    draws: readonly BubbleDraw[],
    camera: PerspectiveCamera,
    width: number,
    height: number,
  ): void {
    camera.updateMatrixWorld();
    const safeWidth = Math.max(1, width);
    const safeHeight = Math.max(1, height);
    p0.set(0, 0, 0.5).unproject(camera);
    p1.set(2 / safeWidth, 0, 0.5).unproject(camera);
    const worldPerPixel = p0.distanceTo(p1);

    for (let index = 0; index < SLOT_COUNT; index += 1) {
      const slot = slots[index]!;
      const command = draws[index];
      if (!command) {
        slot.hide();
        continue;
      }
      const texture = atlas.get(command.tone, command.text);
      if (!texture) {
        slot.hide();
        continue;
      }
      const tone = command.tone === 'warning' ? toneColors.warning : toneColors.accent;
      slot.update(command, texture, camera, safeWidth, safeHeight, worldPerPixel, tone);
    }
  }

  return {
    draw,
    size(tone, text) {
      return atlas.size(tone, text);
    },
    snapshot() {
      const list: RenderedBubble[] = [];
      for (const slot of slots) {
        if (slot.visible) list.push({ ...slot.rendered });
      }
      return list;
    },
    setTheme() {
      atlas.dispose();
      palette = readBubblePalette();
      atlas = createBubbleAtlas(entries, palette);
      toneColors.warning.set(palette.warning);
      toneColors.accent.set(palette.accent);
      for (const slot of slots) slot.resetTexture();
    },
    dispose() {
      scene.remove(group);
      atlas.dispose();
      for (const slot of slots) slot.dispose();
      slots.length = 0;
    },
  };
}
