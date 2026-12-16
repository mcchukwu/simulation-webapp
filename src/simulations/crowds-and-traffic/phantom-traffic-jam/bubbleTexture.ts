import { CanvasTexture, LinearFilter, SRGBColorSpace } from 'three';
import { readToken } from '../../../design/readToken';
import { FORCED_PHRASES, JAM_PHRASES, type ReactionReason } from './reactions';

export const BUBBLE_HEIGHT = 32;
const FONT_SIZE = 12;
const PADDING_X = 12;
const RADIUS = 12;
const SCALE = 2;
const FONT = `600 ${FONT_SIZE}px "Space Grotesk Variable", system-ui, sans-serif`;

export interface BubblePalette {
  surface: string;
  text: string;
  warning: string;
  accent: string;
}

export function readBubblePalette(): BubblePalette {
  return {
    surface: readToken('surface'),
    text: readToken('text'),
    warning: readToken('warning'),
    accent: readToken('accent'),
  };
}

export interface BubbleTexture {
  texture: CanvasTexture;
  width: number;
  height: number;
}

export interface BubbleAtlas {
  get(reason: ReactionReason, text: string): BubbleTexture | undefined;
  size(reason: ReactionReason, text: string): { width: number; height: number } | undefined;
  dispose(): void;
}

function drawBubble(text: string, reason: ReactionReason, palette: BubblePalette): BubbleTexture {
  const measure = document.createElement('canvas').getContext('2d');
  if (!measure) throw new Error('2D canvas unavailable for traffic bubbles');
  measure.font = `600 ${FONT_SIZE * SCALE}px "Space Grotesk Variable", system-ui, sans-serif`;
  const width = Math.ceil(measure.measureText(text).width / SCALE + PADDING_X * 2);
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * SCALE);
  canvas.height = Math.ceil(BUBBLE_HEIGHT * SCALE);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas unavailable for traffic bubbles');

  context.scale(SCALE, SCALE);
  context.font = FONT;
  context.fillStyle = palette.surface;
  context.strokeStyle = reason === 'forced-brake' ? palette.warning : palette.accent;
  context.lineWidth = 1.25;
  context.beginPath();
  context.roundRect(0.625, 0.625, width - 1.25, BUBBLE_HEIGHT - 1.25, RADIUS);
  context.fill();
  context.stroke();

  context.fillStyle = palette.text;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, width / 2, BUBBLE_HEIGHT / 2 + 0.5);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return { texture, width, height: BUBBLE_HEIGHT };
}

/** Pre-renders every phrase up front so update only selects a texture. */
export function createBubbleAtlas(palette: BubblePalette): BubbleAtlas {
  const textures = new Map<string, BubbleTexture>();
  for (const reason of ['forced-brake', 'jam'] as const) {
    const phrases = reason === 'forced-brake' ? FORCED_PHRASES : JAM_PHRASES;
    for (const text of phrases) {
      textures.set(`${reason}:${text}`, drawBubble(text, reason, palette));
    }
  }
  return {
    get(reason, text) {
      return textures.get(`${reason}:${text}`);
    },
    size(reason, text) {
      const item = textures.get(`${reason}:${text}`);
      return item ? { width: item.width, height: item.height } : undefined;
    },
    dispose() {
      for (const item of textures.values()) item.texture.dispose();
      textures.clear();
    },
  };
}
