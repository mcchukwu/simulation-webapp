import { expect, type Page } from '@playwright/test';

export interface TrafficBubbleSnapshot {
  id: number;
  car: number;
  text: string;
  reason: 'forced-brake' | 'jam';
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
}

export interface TrafficSnapshot {
  averageSpeed: number;
  slowCars: number;
  cars: number;
  minGap: number;
  horns: number;
  bubbles: TrafficBubbleSnapshot[];
  box: { left: number; top: number; right: number; bottom: number };
  points: { x: number; y: number }[];
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type TrafficWindow = Window & { __trafficJam?: { snapshot(): TrafficSnapshot } };

export async function trafficSnapshot(page: Page): Promise<TrafficSnapshot> {
  return page.evaluate(() => (window as unknown as TrafficWindow).__trafficJam!.snapshot());
}

export async function revealHud(page: Page): Promise<void> {
  const hud = page.locator('[data-hud-visible]');
  await page.mouse.move(1100, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
  await page.mouse.move(1104, 404);
}

export async function waitForBottomInset(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const debug = (
      window as unknown as { __simHost?: { snapshot(): { insets: { bottom: number } } } }
    ).__simHost?.snapshot();
    return debug !== undefined && debug.insets.bottom > 0;
  });
}

export function bubbleBox(bubble: TrafficBubbleSnapshot): Box {
  return {
    left: bubble.x - bubble.width / 2,
    top: bubble.y - bubble.height / 2,
    right: bubble.x + bubble.width / 2,
    bottom: bubble.y + bubble.height / 2,
  };
}

export function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

export function contains(box: Box, point: { x: number; y: number }): boolean {
  return point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;
}

export function toBox(rect: { x: number; y: number; width: number; height: number }): Box {
  return {
    left: rect.x,
    top: rect.y,
    right: rect.x + rect.width,
    bottom: rect.y + rect.height,
  };
}

export async function elementBox(page: Page, slot: string): Promise<Box> {
  const locator = page.locator(`[data-slot="${slot}"]`);
  const rect = await locator.boundingBox();
  if (!rect) throw new Error(`${slot} box not found`);
  return toBox(rect);
}
