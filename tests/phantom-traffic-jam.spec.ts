import { expect, test, type Page } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';

test.describe.configure({ timeout: 120_000 });

interface TrafficSnapshot {
  averageSpeed: number;
  slowCars: number;
  cars: number;
  minGap: number;
  box: { left: number; top: number; right: number; bottom: number };
  points: { x: number; y: number }[];
}

type TrafficWindow = Window & { __trafficJam?: { snapshot(): TrafficSnapshot } };

async function snapshot(page: Page): Promise<TrafficSnapshot> {
  return page.evaluate(() => (window as unknown as TrafficWindow).__trafficJam!.snapshot());
}

async function revealHud(page: Page): Promise<void> {
  const hud = page.locator('[data-hud-visible]');
  await page.mouse.move(1100, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
  await page.mouse.move(1104, 404);
}

async function waitForBottomInset(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const debug = (
      window as unknown as { __simHost?: { snapshot(): { insets: { bottom: number } } } }
    ).__simHost?.snapshot();
    return debug !== undefined && debug.insets.bottom > 0;
  });
}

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

test('keeps the phone chip clear and edits controls in the sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);

  const chip = page.locator('[data-slot="traffic-readout"]');
  await expect(chip).toBeVisible();
  await expect(chip).toContainText('km/h');
  const tray = page.locator('[data-slot="mobile-controls"]');
  await expect(tray).toBeVisible();
  await expect(tray.getByRole('button', { name: /^(Play|Pause)$/ })).toBeVisible();
  await expect(tray.getByRole('button', { name: 'Brake a car' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Mute sound|Unmute sound/ })).toBeVisible();

  const chipBox = await chip.boundingBox();
  const trayBox = await tray.boundingBox();
  if (!chipBox || !trayBox) throw new Error('mobile chrome boxes not found');
  expect(chipBox.y + chipBox.height).toBeLessThan(trayBox.y);
  expect(Math.abs(chipBox.x + chipBox.width / 2 - 195)).toBeLessThan(2);

  await waitForBottomInset(page);
  const debug = await stageDebug(page);
  const before = await snapshot(page);
  expect(before.box.left).toBeGreaterThanOrEqual(-0.5);
  expect(before.box.right).toBeLessThanOrEqual(390.5);
  expect(before.box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
  expect(before.box.bottom).toBeLessThanOrEqual(844 - debug.insets.bottom + 0.5);

  await tray.getByRole('button', { name: 'Controls' }).click();
  const sheet = page.getByRole('dialog', { name: 'Traffic controls' });
  await expect(sheet).toBeVisible();
  const density = sheet.getByLabel('Density value');
  await expect(density).toHaveValue('24');
  await density.fill('18');
  await density.press('Enter');
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(sheet).toBeHidden();

  await page.waitForFunction(() => {
    const value = (window as unknown as TrafficWindow).__trafficJam?.snapshot();
    return value !== undefined && value.cars === 18;
  });
});

test('fits the loop between the chrome on a landscape phone', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);
  await waitForBottomInset(page);

  const debug = await stageDebug(page);
  const value = await snapshot(page);
  expect(value.box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);
  expect(value.box.right).toBeLessThanOrEqual(844 - debug.insets.right + 0.5);
  expect(value.box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
  expect(value.box.bottom).toBeLessThanOrEqual(390 - debug.insets.bottom + 0.5);
});

test('shows Play under reduced motion and follows the theme switch', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.goto('/sim/phantom-traffic-jam');
  await waitForStageReady(page);
  const transport = page.locator('[data-slot="traffic-transport"]');
  await expect(transport.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(transport.getByRole('button', { name: 'Pause', exact: true })).toHaveCount(0);

  await page
    .locator('[data-slot="hud-top"]')
    .getByRole('button', { name: 'Switch to light theme' })
    .click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.locator('[data-slot="traffic-telemetry"]')).toBeVisible();
});
