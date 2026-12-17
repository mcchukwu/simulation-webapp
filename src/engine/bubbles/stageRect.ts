import type { ViewInsets } from '../viewInsets';
import { clamp } from '../../lib/math';

export interface BubblePoint {
  x: number;
  y: number;
}

export interface BubbleSize {
  width: number;
  height: number;
}

export interface BubbleRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Two bubbles on desktop, one on phones and under reduced motion. */
export function bubbleCapacity(width: number, reducedMotion: boolean): number {
  return reducedMotion || width < 1100 ? 1 : 2;
}

function finiteInset(value: number, limit: number): number {
  const clean = Number.isFinite(value) && value > 0 ? value : 0;
  return Math.min(clean, limit);
}

/** The stage area left free by the HUD, in CSS pixels. */
export function freeStageRect(
  width: number,
  height: number,
  insets: ViewInsets,
  margin = 0,
): BubbleRect {
  const safeWidth = Math.max(1, Number.isFinite(width) ? width : 1);
  const safeHeight = Math.max(1, Number.isFinite(height) ? height : 1);
  const left = finiteInset(insets.left, safeWidth);
  const right = finiteInset(insets.right, safeWidth);
  const top = finiteInset(insets.top, safeHeight);
  const bottom = finiteInset(insets.bottom, safeHeight);
  return {
    left: left + margin,
    top: top + margin,
    right: safeWidth - right - margin,
    bottom: safeHeight - bottom - margin,
  };
}

export function fitCenter(value: number, min: number, max: number): number {
  if (max < min) return (min + max) / 2;
  return clamp(value, min, max);
}
