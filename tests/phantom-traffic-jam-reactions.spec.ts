import { expect, test } from '@playwright/test';
import {
  FORCED_PHRASES,
  JAM_PHRASES,
} from '../src/simulations/crowds-and-traffic/phantom-traffic-jam/reactions';
import { stageDebug, waitForStageReady } from './support/stage';
import {
  bubbleBox,
  contains,
  elementBox,
  overlaps,
  revealHud,
  trafficSnapshot as snapshot,
  type TrafficWindow,
} from './support/traffic';

test.describe.configure({ timeout: 120_000 });

test('complains and honks causally, inside the free area and clear of the ring', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);
  await revealHud(page);
  await page.waitForTimeout(400);

  const quiet = await snapshot(page);
  expect(quiet.horns).toBe(0);
  expect(quiet.bubbles).toEqual([]);

  const transport = page.locator('[data-slot="traffic-transport"]');
  await transport.getByRole('button', { name: 'Brake a car' }).click();
  await page.waitForFunction(
    () => {
      const value = (window as unknown as TrafficWindow).__trafficJam?.snapshot();
      return value !== undefined && value.horns >= 1 && value.bubbles.length >= 1;
    },
    undefined,
    { timeout: 10_000 },
  );

  const after = await snapshot(page);
  const debug = await stageDebug(page);
  expect(after.horns).toBeGreaterThanOrEqual(1);
  expect(after.bubbles.length).toBeLessThanOrEqual(2);
  const telemetry = await elementBox(page, 'traffic-telemetry');
  const dock = await elementBox(page, 'parameter-dock');
  const transportBox = await elementBox(page, 'traffic-transport');
  const ringCenter = {
    x: (after.box.left + after.box.right) / 2,
    y: (after.box.top + after.box.bottom) / 2,
  };

  for (const bubble of after.bubbles) {
    expect([...FORCED_PHRASES, ...JAM_PHRASES]).toContain(bubble.text);
    expect(bubble.text.length).toBeLessThanOrEqual(16);
    const box = bubbleBox(bubble);
    expect(box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);
    expect(box.right).toBeLessThanOrEqual(1280 - debug.insets.right + 0.5);
    expect(box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
    expect(box.bottom).toBeLessThanOrEqual(800 - debug.insets.bottom + 0.5);
    expect(overlaps(box, telemetry)).toBe(false);
    expect(overlaps(box, dock)).toBe(false);
    expect(overlaps(box, transportBox)).toBe(false);
    for (const point of after.points) {
      expect(contains(box, point), 'bubbles must not cover cars on the ring').toBe(false);
    }
    const car = after.points[bubble.car];
    if (!car) throw new Error('bubble car has no projected point');
    expect(Math.hypot(bubble.x - car.x, bubble.y - car.y)).toBeLessThan(180);
    expect(Math.hypot(bubble.x - ringCenter.x, bubble.y - ringCenter.y)).toBeLessThan(
      Math.hypot(car.x - ringCenter.x, car.y - ringCenter.y),
    );
  }

  await transport.getByRole('button', { name: 'Reset' }).click();
  await page.waitForFunction(
    () => {
      const value = (window as unknown as TrafficWindow).__trafficJam?.snapshot();
      return value !== undefined && value.horns === 0 && value.bubbles.length === 0;
    },
    undefined,
    { timeout: 10_000 },
  );
});

test('keeps phone bubbles to one and off the chip and tray', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);

  const tray = page.locator('[data-slot="mobile-controls"]');
  await tray.getByRole('button', { name: 'Brake a car' }).click();
  await page.waitForFunction(
    () => {
      const value = (window as unknown as TrafficWindow).__trafficJam?.snapshot();
      return value !== undefined && value.bubbles.length >= 1;
    },
    undefined,
    { timeout: 10_000 },
  );

  const debug = await stageDebug(page);
  const chip = await elementBox(page, 'traffic-readout');
  const trayBox = await elementBox(page, 'mobile-controls');
  let mostSeen = 0;
  for (let sample = 0; sample < 25; sample += 1) {
    const value = await snapshot(page);
    mostSeen = Math.max(mostSeen, value.bubbles.length);
    for (const bubble of value.bubbles) {
      const box = bubbleBox(bubble);
      expect(box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);
      expect(box.right).toBeLessThanOrEqual(390 - debug.insets.right + 0.5);
      expect(box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
      expect(box.bottom).toBeLessThanOrEqual(844 - debug.insets.bottom + 0.5);
      expect(overlaps(box, chip)).toBe(false);
      expect(overlaps(box, trayBox)).toBe(false);
    }
    await page.waitForTimeout(140);
  }
  expect(mostSeen).toBeLessThanOrEqual(1);
});
