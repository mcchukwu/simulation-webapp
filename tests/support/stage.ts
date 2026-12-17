import { expect, type Page } from '@playwright/test';
import { viewOffsetFor } from '../../src/engine/viewInsets';

export interface Viewport {
  width: number;
  height: number;
}

export interface StageDebug {
  view: {
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
    fullWidth: number;
    fullHeight: number;
  } | null;
  insets: { top: number; right: number; bottom: number; left: number };
}

export interface RippleSnapshot {
  drops: number;
  energy: number;
  grid: number;
  box: { left: number; top: number; right: number; bottom: number };
}

export interface StageRoute {
  simulation?: boolean;
  ripple?: boolean;
  /** A bespoke interface owns its own chrome instead of the default dock and tray. */
  bespoke?: boolean;
}

type StageWindow = Window & {
  __simHost?: { snapshot(): StageDebug };
  __rippleTank?: { snapshot(): RippleSnapshot };
};

export async function waitForStageReady(page: Page): Promise<void> {
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready', {
    timeout: 30_000,
  });
  await page.waitForFunction(() => {
    const debug = (window as unknown as StageWindow).__simHost?.snapshot();
    return debug !== undefined && debug.insets.top > 0;
  });
}

export async function stageDebug(page: Page): Promise<StageDebug> {
  return page.evaluate(() => (window as unknown as StageWindow).__simHost!.snapshot());
}

export async function rippleSnapshot(page: Page): Promise<RippleSnapshot | null> {
  return page.evaluate(() => (window as unknown as StageWindow).__rippleTank?.snapshot() ?? null);
}

interface PngStats {
  width: number;
  height: number;
  range: number;
  colours: number;
}

async function pngStats(page: Page, buffer: Buffer): Promise<PngStats> {
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('2d context unavailable');
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let min = 255;
    let max = 0;
    const colours = new Set<number>();
    for (let index = 0; index < data.length; index += 4) {
      const luminance = data[index]! * 0.299 + data[index + 1]! * 0.587 + data[index + 2]! * 0.114;
      if (luminance < min) min = luminance;
      if (luminance > max) max = luminance;
      colours.add(
        ((data[index]! >> 3) << 10) | ((data[index + 1]! >> 3) << 5) | (data[index + 2]! >> 3),
      );
    }
    return { width: canvas.width, height: canvas.height, range: max - min, colours: colours.size };
  }, buffer.toString('base64'));
}

/** The centre of the free area is clear of the HUD, so a clip there is canvas pixels only. */
export async function expectCanvasLive(page: Page): Promise<void> {
  const { view, insets } = await stageDebug(page);
  if (!view) throw new Error('stage has no camera view');

  const freeWidth = view.fullWidth - insets.left - insets.right;
  const freeHeight = view.fullHeight - insets.top - insets.bottom;
  const width = Math.floor((Math.min(320, freeWidth * 0.5) * 2) / 2) & ~1;
  const height = Math.floor((Math.min(240, freeHeight * 0.5) * 2) / 2) & ~1;
  const clip = {
    x: Math.round(insets.left + (freeWidth - width) / 2),
    y: Math.round(insets.top + (freeHeight - height) / 2),
    width,
    height,
  };

  const first = await page.screenshot({ clip });
  await page.waitForTimeout(350);
  const second = await page.screenshot({ clip });
  expect(Buffer.compare(first, second), 'canvas frames should differ without input').not.toBe(0);

  const stats = await pngStats(page, first);
  expect(stats.width).toBe(clip.width);
  expect(stats.height).toBe(clip.height);
  expect(stats.range, 'canvas should paint more than a flat colour').toBeGreaterThan(8);
  expect(stats.colours, 'canvas should paint a scene').toBeGreaterThan(6);
}

function chromeBox(chrome: Record<string, { width: number; height: number } | null>, key: string) {
  const box = chrome[key];
  expect(box, `${key} chrome should be present`).not.toBeNull();
  return box!;
}

export async function expectStageLayout(
  page: Page,
  viewport: Viewport,
  route: StageRoute,
): Promise<void> {
  const debug = await stageDebug(page);
  expect(debug.view, 'camera view offset should be active').not.toBeNull();
  const { view, insets } = debug;
  if (!view) return;

  const expected = viewOffsetFor(view.fullWidth, view.fullHeight, insets);
  expect(view.width).toBe(view.fullWidth);
  expect(view.height).toBe(view.fullHeight);
  expect(view.offsetX).toBeCloseTo(expected.x, 1);
  expect(view.offsetY).toBeCloseTo(expected.y, 1);

  const chrome = await page.evaluate(() => {
    const box = (selector: string) => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    };
    return {
      top: box('[data-slot="hud-top"]'),
      dock: box('[data-slot="parameter-dock"]'),
      tray: box('[data-slot="mobile-controls"]'),
    };
  });

  expect(insets.top).toBeGreaterThanOrEqual(chromeBox(chrome, 'top').height);
  if (viewport.width >= 1100) {
    if (!route.bespoke) {
      expect(insets.right).toBeGreaterThanOrEqual(chromeBox(chrome, 'dock').width);
    }
  } else {
    expect(insets.bottom).toBeGreaterThanOrEqual(chromeBox(chrome, 'tray').height);
  }

  if (route.ripple) {
    const ripple = await rippleSnapshot(page);
    expect(ripple, 'ripple tank snapshot').not.toBeNull();
    const box = ripple!.box;
    expect(box.left).toBeGreaterThanOrEqual(insets.left - 0.5);
    expect(box.right).toBeLessThanOrEqual(view.fullWidth - insets.right + 0.5);
    expect(box.top).toBeGreaterThanOrEqual(insets.top - 0.5);
    expect(box.bottom).toBeLessThanOrEqual(view.fullHeight - insets.bottom + 0.5);
  }
}

export async function expectReducedMotionPaused(
  page: Page,
  waitForReady: () => Promise<void>,
): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await waitForReady();
  const play = page.getByRole('button', { name: 'Play', exact: true });
  await expect(play).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toHaveCount(0);
  const box = await play.boundingBox();
  expect(box, 'play button box').not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
}
