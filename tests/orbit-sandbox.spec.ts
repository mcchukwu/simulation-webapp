import { expect, test } from '@playwright/test';
import { stageDebug, waitForStageReady } from './support/stage';

test.describe.configure({ timeout: 120_000 });

export interface OrbitSnapshot {
  status: 'orbit' | 'escape' | 'impact';
  altitude: number;
  speed: number;
  period: number;
  launches: number;
  preview: boolean;
  previewPoints: number;
  pulses: number;
  trail: number;
  box: { left: number; top: number; right: number; bottom: number };
  launchScreen: { x: number; y: number };
  camera: { x: number; y: number; z: number };
}

type OrbitWindow = Window & { __orbitSandbox?: { snapshot(): OrbitSnapshot } };

export async function orbitSnapshot(page: import('@playwright/test').Page) {
  return page.evaluate(() => (window as unknown as OrbitWindow).__orbitSandbox!.snapshot());
}

export async function revealHud(page: import('@playwright/test').Page): Promise<void> {
  const hud = page.locator('[data-hud-visible]');
  await page.mouse.move(1100, 400);
  await expect(hud).toHaveAttribute('data-hud-visible', 'true');
  await page.mouse.move(1104, 404);
}

test('mounts the orbit sandbox without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sim/orbit-sandbox');
  await expect(page.getByRole('heading', { name: 'Orbit sandbox' })).toBeVisible();
  await waitForStageReady(page);
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByText('Loading the simulation...')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('shows telemetry, controls, transport and applies the three presets', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sim/orbit-sandbox');
  await waitForStageReady(page);
  await revealHud(page);

  const telemetry = page.locator('[data-slot="orbit-telemetry"]');
  const dock = page.locator('[data-slot="parameter-dock"]');
  const transport = page.locator('[data-slot="orbit-transport"]');
  await expect(telemetry).toBeVisible();
  await expect(dock).toBeVisible();
  await expect(transport).toBeVisible();
  await expect(telemetry.getByText('Live flight')).toBeVisible();
  await expect(telemetry).toContainText('Orbit');
  await expect(
    telemetry.getByRole('img', { name: /Speed over the last six seconds/ }),
  ).toBeVisible();
  await expect(telemetry.getByText(/Drag from the cannon to aim and fire/)).toBeVisible();

  const speed = dock.getByLabel('Launch speed value');
  const direction = dock.getByLabel('Direction value');
  await expect(speed).toHaveValue('6.8');
  await expect(direction).toHaveValue('0');
  const presets = dock.getByRole('group', { name: 'Presets' });
  await expect(presets.getByRole('button', { name: 'Circular' })).toBeVisible();
  await expect(presets.getByRole('button', { name: 'Ellipse' })).toBeVisible();
  await expect(presets.getByRole('button', { name: 'Escape' })).toBeVisible();
  await expect(transport.getByRole('button', { name: 'Launch' })).toBeVisible();

  const telemetryBox = await telemetry.boundingBox();
  const dockBox = await dock.boundingBox();
  const transportBox = await transport.boundingBox();
  if (!telemetryBox || !dockBox || !transportBox) throw new Error('panel boxes not found');
  expect(telemetryBox.x + telemetryBox.width).toBeLessThan(dockBox.x);
  expect(telemetryBox.y + telemetryBox.height).toBeLessThan(transportBox.y);
  expect(transportBox.x + transportBox.width / 2).toBeCloseTo(640, 0);

  const debug = await stageDebug(page);
  expect(debug.insets.left).toBeGreaterThanOrEqual(telemetryBox.width);
  expect(debug.insets.right).toBeGreaterThanOrEqual(dockBox.width);
  expect(debug.insets.bottom).toBeGreaterThanOrEqual(transportBox.height);
  const framed = await orbitSnapshot(page);
  expect(framed.box.left).toBeGreaterThanOrEqual(debug.insets.left - 0.5);
  expect(framed.box.right).toBeLessThanOrEqual(1280 - debug.insets.right + 0.5);
  expect(framed.box.top).toBeGreaterThanOrEqual(debug.insets.top - 0.5);
  expect(framed.box.bottom).toBeLessThanOrEqual(800 - debug.insets.bottom + 0.5);
  expect(framed.status).toBe('orbit');
  expect(framed.launches).toBe(1);
  expect(framed.trail).toBeGreaterThan(50);
  expect(framed.altitude).toBeGreaterThan(1800);
  expect(framed.altitude).toBeLessThan(2600);
  expect(framed.speed).toBeGreaterThan(6.5);
  expect(framed.speed).toBeLessThan(7);

  await transport.getByRole('button', { name: 'Launch' }).click();
  await expect.poll(async () => (await orbitSnapshot(page)).launches).toBe(2);

  await presets.getByRole('button', { name: 'Ellipse' }).click();
  await expect(speed).toHaveValue('6.35');
  await expect(direction).toHaveValue('0');
  await expect.poll(async () => (await orbitSnapshot(page)).launches).toBe(3);
  expect((await orbitSnapshot(page)).status).toBe('orbit');

  await presets.getByRole('button', { name: 'Escape' }).click();
  await expect(speed).toHaveValue('9.8');
  await expect.poll(async () => (await orbitSnapshot(page)).status).toBe('escape');
  await expect.poll(async () => (await orbitSnapshot(page)).launches).toBe(4);
  await expect(telemetry).toContainText('Escape');

  await presets.getByRole('button', { name: 'Circular' }).click();
  await expect(speed).toHaveValue('6.8');
  await expect.poll(async () => (await orbitSnapshot(page)).status).toBe('orbit');
  await expect.poll(async () => (await orbitSnapshot(page)).launches).toBe(5);
});

test('follows the theme switch', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/sim/orbit-sandbox');
  await waitForStageReady(page);
  await expect(page.locator('html')).toHaveClass(/dark/);

  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();

  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
});
