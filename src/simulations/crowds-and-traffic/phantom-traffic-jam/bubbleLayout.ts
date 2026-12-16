import type { ViewInsets } from '../../../engine/viewInsets';
import { clamp } from '../../../lib/math';
import { ROAD_RADIUS, ROAD_WIDTH } from './path';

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

const ROAD_GAP = 18;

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

function fitCenter(value: number, min: number, max: number): number {
  if (max < min) return (min + max) / 2;
  return clamp(value, min, max);
}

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
