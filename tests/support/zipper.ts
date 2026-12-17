import type { Page } from '@playwright/test';

export interface ZipperBubbleSnapshot {
  id: number;
  carId: number;
  text: string;
  tone: 'accent' | 'warning';
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
}

export interface ZipperSnapshot {
  flow: number;
  delay: number;
  averageSpeed: number;
  conflicts: number;
  merged: number;
  passed: number;
  cars: number;
  waves: number;
  flowSetting: number;
  mergeAt: number;
  mergePointZ: number;
  laneEndZ: number;
  takeTurns: boolean;
  minGap: number;
  time: number;
  horns: number;
  box: { left: number; top: number; right: number; bottom: number };
  handle: { x: number; y: number };
  points: { id: number; lane: number; x: number; y: number; z: number }[];
  bubbles: ZipperBubbleSnapshot[];
}

export type ZipperWindow = Window & { __zipperMerge?: { snapshot(): ZipperSnapshot } };

export async function zipperSnapshot(page: Page): Promise<ZipperSnapshot> {
  return page.evaluate(() => (window as unknown as ZipperWindow).__zipperMerge!.snapshot());
}

export function bubbleBox(bubble: ZipperBubbleSnapshot) {
  return {
    left: bubble.x - bubble.width / 2,
    top: bubble.y - bubble.height / 2,
    right: bubble.x + bubble.width / 2,
    bottom: bubble.y + bubble.height / 2,
  };
}
