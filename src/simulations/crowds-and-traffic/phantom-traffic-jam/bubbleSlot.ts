import {
  BufferAttribute,
  BufferGeometry,
  type Color,
  Group,
  Line,
  LineBasicMaterial,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import type { PerspectiveCamera } from 'three';
import type { BubbleTexture } from './bubbleTexture';
import type { ReactionReason } from './reactions';

const LINE_OPACITY = 0.75;

export interface BubbleDraw {
  id: number;
  car: number;
  text: string;
  reason: ReactionReason;
  centerX: number;
  centerY: number;
  anchorX: number;
  anchorY: number;
  width: number;
  height: number;
  opacity: number;
  scale: number;
}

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

export interface BubbleSlot {
  visible: boolean;
  rendered: RenderedBubble;
  update(
    draw: BubbleDraw,
    texture: BubbleTexture,
    camera: PerspectiveCamera,
    width: number,
    height: number,
    worldPerPixel: number,
    tone: Color,
  ): void;
  hide(): void;
  resetTexture(): void;
  dispose(): void;
}

const worldCenter = new Vector3();
const worldAnchor = new Vector3();

export function createBubbleSlot(group: Group): BubbleSlot {
  const geometry = new BufferGeometry();
  const positions = new BufferAttribute(new Float32Array(6), 3);
  geometry.setAttribute('position', positions);
  const lineMaterial = new LineBasicMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const line = new Line(geometry, lineMaterial);
  line.frustumCulled = false;
  line.renderOrder = 18;
  line.visible = false;
  const material = new SpriteMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new Sprite(material);
  sprite.frustumCulled = false;
  sprite.renderOrder = 20;
  sprite.visible = false;
  group.add(line, sprite);

  let texture: BubbleTexture | null = null;
  const slot: BubbleSlot = {
    visible: false,
    rendered: {
      id: 0,
      car: 0,
      text: '',
      reason: 'jam',
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      opacity: 0,
    },
    update(draw, nextTexture, camera, width, height, worldPerPixel, tone) {
      worldCenter
        .set((draw.centerX / width) * 2 - 1, -(draw.centerY / height) * 2 + 1, 0.5)
        .unproject(camera);
      worldAnchor
        .set((draw.anchorX / width) * 2 - 1, -(draw.anchorY / height) * 2 + 1, 0.5)
        .unproject(camera);

      sprite.position.copy(worldCenter);
      sprite.scale.set(
        draw.width * worldPerPixel * draw.scale,
        draw.height * worldPerPixel * draw.scale,
        1,
      );
      if (texture !== nextTexture) {
        material.map = nextTexture.texture;
        material.needsUpdate = true;
        texture = nextTexture;
      }
      material.opacity = draw.opacity;
      sprite.visible = draw.opacity > 0.01;

      positions.setXYZ(0, worldAnchor.x, worldAnchor.y, worldAnchor.z);
      positions.setXYZ(1, worldCenter.x, worldCenter.y, worldCenter.z);
      positions.needsUpdate = true;
      lineMaterial.color.copy(tone);
      lineMaterial.opacity = draw.opacity * LINE_OPACITY;
      line.visible = draw.opacity > 0.01;

      slot.visible = true;
      const rendered = slot.rendered;
      rendered.id = draw.id;
      rendered.car = draw.car;
      rendered.text = draw.text;
      rendered.reason = draw.reason;
      rendered.x = draw.centerX;
      rendered.y = draw.centerY;
      rendered.width = draw.width;
      rendered.height = draw.height;
      rendered.opacity = draw.opacity;
    },
    hide() {
      sprite.visible = false;
      line.visible = false;
      slot.visible = false;
    },
    resetTexture() {
      texture = null;
      material.map = null;
      material.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      lineMaterial.dispose();
      material.dispose();
    },
  };
  return slot;
}
