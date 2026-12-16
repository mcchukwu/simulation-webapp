import { expect, test, type Page } from '@playwright/test';
import type { ProbeSnapshot, ProbeWindow } from './fixtures/probe-types';

async function mountProbe(page: Page, padding: string): Promise<ProbeSnapshot> {
  await page.goto('/tests/fixtures/host.html');
  await page.waitForFunction(
    () => typeof (window as unknown as ProbeWindow).__probeHost === 'function',
  );

  return page.evaluate(
    (value) =>
      (window as unknown as ProbeWindow).__probeHost({
        width: 400,
        height: 300,
        padding: value,
      }),
    padding,
  );
}

function expectCanvasBox(snapshot: ProbeSnapshot, width: number, height: number) {
  expect(snapshot.canvasWidth).toBeCloseTo(width, 0);
  expect(snapshot.canvasHeight).toBeCloseTo(height, 0);
  expect(snapshot.width).toBeCloseTo(width, 0);
  expect(snapshot.height).toBeCloseTo(height, 0);
  expect(snapshot.cameraAspect).toBeCloseTo(width / height, 2);
  expect(snapshot.bufferWidth / snapshot.bufferHeight).toBeCloseTo(width / height, 2);
  expect(snapshot.resizes.at(-1)).toMatchObject({ width, height });
  expect(snapshot.resizes.at(-1)?.cameraAspect).toBeCloseTo(width / height, 2);
}

test('sizes the canvas and camera from the canvas box with padding on every side', async ({
  page,
}) => {
  const snapshot = await mountProbe(page, '20px');
  expectCanvasBox(snapshot, 360, 260);
});

test('sizes the canvas and camera from the canvas box with bottom padding only', async ({
  page,
}) => {
  const snapshot = await mountProbe(page, '0 0 20px');
  expectCanvasBox(snapshot, 400, 280);
});

test('updates the camera aspect and tells the simulation after a resize', async ({ page }) => {
  const initial = await mountProbe(page, '20px');
  expectCanvasBox(initial, 360, 260);

  await page.evaluate(() => {
    (window as unknown as ProbeWindow).__probeResize(500, 360);
  });
  await page.waitForFunction(
    () => (window as unknown as ProbeWindow).__probeSnapshot().resizes.length > 1,
  );

  const resized = await page.evaluate(() => (window as unknown as ProbeWindow).__probeSnapshot());
  expectCanvasBox(resized, 460, 320);
});

test('applies measured insets to the camera', async ({ page }) => {
  const initial = await mountProbe(page, '0');
  expect(initial.view).toBeNull();
  expect(initial.insets).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });

  await page.evaluate(() => {
    (window as unknown as ProbeWindow).__probeSetInsets({
      top: 20,
      right: 100,
      bottom: 40,
      left: 0,
    });
  });

  const snapshot = await page.evaluate(() => (window as unknown as ProbeWindow).__probeSnapshot());
  expect(snapshot.view).toMatchObject({
    offsetX: 50,
    offsetY: 10,
    width: 400,
    height: 300,
    fullWidth: 400,
    fullHeight: 300,
  });
  expect(snapshot.insets).toEqual({ top: 20, right: 100, bottom: 40, left: 0 });
});

test('re-applies the measured insets after a resize', async ({ page }) => {
  const initial = await mountProbe(page, '0');
  expectCanvasBox(initial, 400, 300);

  await page.evaluate(() => {
    (window as unknown as ProbeWindow).__probeSetInsets({
      top: 0,
      right: 120,
      bottom: 60,
      left: 0,
    });
    (window as unknown as ProbeWindow).__probeResize(500, 360);
  });
  await page.waitForFunction(
    () => (window as unknown as ProbeWindow).__probeSnapshot().resizes.length > 1,
  );

  const snapshot = await page.evaluate(() => (window as unknown as ProbeWindow).__probeSnapshot());
  expect(snapshot.view).toMatchObject({
    offsetX: 60,
    offsetY: 30,
    fullWidth: 500,
    fullHeight: 360,
  });
});

test('clears the camera offset when the insets go away', async ({ page }) => {
  await mountProbe(page, '0');
  await page.evaluate(() => {
    (window as unknown as ProbeWindow).__probeSetInsets({
      top: 0,
      right: 100,
      bottom: 0,
      left: 0,
    });
  });
  await page.evaluate(() => {
    (window as unknown as ProbeWindow).__probeSetInsets({ top: 0, right: 0, bottom: 0, left: 0 });
  });

  const snapshot = await page.evaluate(() => (window as unknown as ProbeWindow).__probeSnapshot());
  expect(snapshot.view).toBeNull();
});

test('names and focuses the canvas', async ({ page }) => {
  const snapshot = await mountProbe(page, '0');
  expect(snapshot.canvasTabIndex).toBe(0);
  expect(snapshot.canvasLabel).toBe('Probe scene');
});

test('reports playback and the starting tier', async ({ page }) => {
  const initial = await mountProbe(page, '0');
  expect(initial.playback).toEqual([true]);
  expect(initial.tiers).toEqual(['high']);

  await page.evaluate(() => (window as unknown as ProbeWindow).__probePause());
  const paused = await page.evaluate(() => (window as unknown as ProbeWindow).__probeSnapshot());
  expect(paused.playback).toEqual([true, false]);

  await page.evaluate(() => (window as unknown as ProbeWindow).__probeStart());
  const resumed = await page.evaluate(() => (window as unknown as ProbeWindow).__probeSnapshot());
  expect(resumed.playback).toEqual([true, false, true]);
});

test('forwards actions and reads simulation data', async ({ page }) => {
  await mountProbe(page, '0');
  expect(await page.evaluate(() => (window as unknown as ProbeWindow).__probeRead())).toEqual({
    count: 0,
    mode: 'probe',
  });

  await page.evaluate(() => {
    const probe = window as unknown as ProbeWindow;
    probe.__probeAction('tap');
    probe.__probeAction('mode', 'manual');
  });

  expect(await page.evaluate(() => (window as unknown as ProbeWindow).__probeRead())).toEqual({
    count: 1,
    mode: 'manual',
  });
});

test('feeds clamped energy to the audio sink', async ({ page }) => {
  const initial = await mountProbe(page, '0');
  await page.waitForFunction(() => {
    const probe = window as unknown as ProbeWindow;
    return probe.__probeSnapshot().intensities.length > 0;
  });

  const first = await page.evaluate(() => (window as unknown as ProbeWindow).__probeSnapshot());
  expect(first.intensities.at(-1)).toBeCloseTo(0.5, 2);
  expect(first.intensities.length).toBeGreaterThanOrEqual(initial.intensities.length);

  await page.evaluate(() => (window as unknown as ProbeWindow).__probeEnergy(2));
  await page.waitForFunction(
    () => (window as unknown as ProbeWindow).__probeSnapshot().intensities.at(-1) === 1,
  );

  await page.evaluate(() => (window as unknown as ProbeWindow).__probeEnergy(-1));
  await page.waitForFunction(
    () => (window as unknown as ProbeWindow).__probeSnapshot().intensities.at(-1) === 0,
  );

  const beforeNaN = await page.evaluate(
    () => (window as unknown as ProbeWindow).__probeSnapshot().intensities.length,
  );
  await page.evaluate(() => (window as unknown as ProbeWindow).__probeEnergy(Number.NaN));
  await page.waitForTimeout(400);

  const afterNaN = await page.evaluate(
    () => (window as unknown as ProbeWindow).__probeSnapshot().intensities.length,
  );
  expect(afterNaN).toBe(beforeNaN);
});
