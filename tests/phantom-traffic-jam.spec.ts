import { expect, test } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';
import { revealHud, trafficSnapshot as snapshot, type TrafficWindow } from './support/traffic';

test.describe.configure({ timeout: 120_000 });

test('mounts the phantom traffic jam without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/phantom-traffic-jam');
  await expect(page.getByRole('heading', { name: 'Phantom traffic jam' })).toBeVisible();
  await expect(page.locator('[data-slot="stage"]')).toHaveAttribute('data-status', 'ready');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByText('Loading the simulation...')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('shows separate telemetry, controls and transport on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);
  await revealHud(page);

  const telemetry = page.locator('[data-slot="traffic-telemetry"]');
  const dock = page.locator('[data-slot="parameter-dock"]');
  const transport = page.locator('[data-slot="traffic-transport"]');
  await expect(telemetry).toBeVisible();
  await expect(dock).toBeVisible();
  await expect(transport).toBeVisible();
  await expect(telemetry.getByText('Live traffic')).toBeVisible();
  await expect(
    telemetry.getByRole('img', { name: /Average speed over the last six seconds/ }),
  ).toBeVisible();
  await expect(telemetry.getByText(/Click a car to tap its brakes/)).toBeVisible();
  await expect(dock.getByRole('img')).toHaveCount(0);

  const density = dock.getByLabel('Density value');
  const following = dock.getByLabel('Following gap value');
  const reaction = dock.getByLabel('Reaction time value');
  await expect(density).toHaveValue('24');
  await expect(following).toHaveValue('10');
  await expect(reaction).toHaveValue('0.8');
  await expect(transport.getByRole('button', { name: 'Brake a car' })).toBeVisible();

  const telemetryBox = await telemetry.boundingBox();
  const dockBox = await dock.boundingBox();
  const transportBox = await transport.boundingBox();
  if (!telemetryBox || !dockBox || !transportBox) throw new Error('panel boxes not found');
  expect(telemetryBox.x + telemetryBox.width).toBeLessThan(dockBox.x);
  expect(telemetryBox.y + telemetryBox.height).toBeLessThan(transportBox.y);
  expect(transportBox.x + transportBox.width / 2).toBeCloseTo(640, 0);

  await expect
    .poll(async () => (await stageDebug(page)).insets.left)
    .toBeGreaterThanOrEqual(telemetryBox.width);
  const debug = await stageDebug(page);
  expect(debug.insets.right).toBeGreaterThanOrEqual(dockBox.width);
  expect(debug.insets.bottom).toBeGreaterThanOrEqual(transportBox.height);
  const framed = await snapshot(page);
  expect(framed.box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);
  expect(framed.box.right).toBeLessThanOrEqual(1280 - debug.insets.right + 0.5);
  expect(framed.box.bottom).toBeLessThanOrEqual(800 - debug.insets.bottom + 0.5);

  await dock.getByRole('button', { name: 'Smooth flow' }).click();
  await expect(density).toHaveValue('14');
  await expect(reaction).toHaveValue('0.3');

  await dock.getByRole('button', { name: 'One brake tap' }).click();
  await expect(density).toHaveValue('24');
  await expect(following).toHaveValue('10');
  await expect(reaction).toHaveValue('0.8');
  await page.waitForFunction(
    () => {
      const value = (window as unknown as TrafficWindow).__trafficJam?.snapshot();
      return value !== undefined && value.slowCars >= 2;
    },
    undefined,
    { timeout: 20_000 },
  );

  const after = await snapshot(page);
  expect(after.cars).toBe(24);
  expect(after.minGap).toBeGreaterThan(0);
});

test('folds the controls and keeps the folded state through the HUD fade', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);
  await revealHud(page);

  const dock = page.locator('[data-slot="parameter-dock"]');
  const before = await stageDebug(page);
  await dock.getByRole('button', { name: 'Hide controls' }).click();
  const show = dock.getByRole('button', { name: 'Show controls' });
  await expect(show).toBeVisible();
  await expect(dock.getByLabel('Density value')).toHaveCount(0);

  await expect
    .poll(async () => (await stageDebug(page)).insets.right)
    .toBeLessThan(before.insets.right - 200);
  const debug = await stageDebug(page);
  const framed = await snapshot(page);
  expect(framed.box.right).toBeLessThanOrEqual(1280 - debug.insets.right + 0.5);
  expect(framed.box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);

  await page.mouse.move(640, 300);
  await expect(page.locator('[data-hud-visible]')).toHaveAttribute('data-hud-visible', 'true');
  await expect(page.locator('[data-hud-visible]')).toHaveAttribute('data-hud-visible', 'false', {
    timeout: 8_000,
  });
  await page.mouse.move(644, 304);
  await expect(page.locator('[data-hud-visible]')).toHaveAttribute('data-hud-visible', 'true');
  await expect(show).toBeVisible();

  await revealHud(page);
  await show.click();
  await expect(dock.getByRole('button', { name: 'Hide controls' })).toBeVisible();
  await expect(dock.getByLabel('Density value')).toHaveValue('24');
  await expect
    .poll(async () => (await stageDebug(page)).insets.right)
    .toBeGreaterThanOrEqual(before.insets.right - 1);

  const telemetry = page.locator('[data-slot="traffic-telemetry"]');
  await telemetry.getByRole('button', { name: 'Hide data' }).click();
  const showData = telemetry.getByRole('button', { name: 'Show data' });
  await expect(showData).toBeVisible();
  await expect(telemetry.getByText('Live traffic')).toHaveCount(0);
  await expect
    .poll(async () => (await stageDebug(page)).insets.left)
    .toBeLessThan(before.insets.left - 150);
  const dataDebug = await stageDebug(page);
  const reframed = await snapshot(page);
  expect(reframed.box.left).toBeGreaterThanOrEqual(dataDebug.insets.left - 0.5);
  await revealHud(page);
  await showData.click();
  await expect(telemetry.getByRole('button', { name: 'Hide data' })).toBeVisible();
  await expect
    .poll(async () => (await stageDebug(page)).insets.left)
    .toBeGreaterThanOrEqual(before.insets.left - 1);
});

test('brakes the car under the pointer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);
  await revealHud(page);
  await page.waitForTimeout(300);

  const before = await snapshot(page);
  expect(before.slowCars).toBe(0);
  const target = before.points.find(
    (point) => point.x > 120 && point.x < 880 && point.y > 140 && point.y < 700,
  );
  if (!target) throw new Error('no car point clear of the HUD');

  const canvas = await page.locator('canvas').boundingBox();
  if (!canvas) throw new Error('canvas has no box');
  await page.mouse.click(canvas.x + target.x, canvas.y + target.y);
  await page.waitForFunction(
    () => {
      const value = (window as unknown as TrafficWindow).__trafficJam?.snapshot();
      return value !== undefined && value.slowCars >= 1;
    },
    undefined,
    { timeout: 10_000 },
  );

  const after = await snapshot(page);
  expect(after.slowCars).toBeGreaterThan(0);
});

test('shows Play under reduced motion and follows the theme switch', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);
  const transport = page.locator('[data-slot="traffic-transport"]');
  await expect(transport.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(transport.getByRole('button', { name: 'Pause', exact: true })).toHaveCount(0);
  await page.waitForTimeout(300);
  const paused = await snapshot(page);
  expect(paused.horns).toBe(0);
  expect(paused.bubbles).toEqual([]);

  await page
    .locator('[data-slot="hud-top"]')
    .getByRole('button', { name: 'Switch to light theme' })
    .click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.locator('[data-slot="traffic-telemetry"]')).toBeVisible();
});
