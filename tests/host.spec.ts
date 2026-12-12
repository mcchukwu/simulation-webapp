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
